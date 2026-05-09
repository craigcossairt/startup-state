/**
 * POST /api/playbook/synthesize
 *
 * Body: { step_id: string, persona: Persona | null }
 *
 * Returns: SSE stream of `data: <chunk>\n\n` lines containing JSON
 * fragments with the persona-specific synthesis. Final event is a
 * `data: [DONE]\n\n` terminator. The client renders chunks as they
 * arrive (streaming markdown into the placeholder).
 *
 * Cache semantics:
 *  - On request, compute persona_hash. Look up playbook_synthesis(step_id, persona_hash).
 *  - HIT  → stream the cached content back at "synthetic" chunks so the
 *          client UX is identical (no flash of fully-rendered content).
 *  - MISS → call Claude, stream tokens to the client, accumulate the
 *          full response, write to cache on success.
 *
 * The Claude call is grounded on:
 *   - The canonical body (journey_step_canonical.body_md + key_claims + links)
 *   - 8-12 step-relevant programs from the existing matcher
 *   - The persona
 */
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { personaHash, type CanonicalStep } from "@/lib/playbook";
import { topicsForStep } from "@/lib/step-topics";
import { matchResources, type Resource } from "@/lib/matching";
import {
  EMPTY_PERSONA,
  STAGE_LABEL,
  type Persona,
} from "@/lib/persona";

export const runtime = "nodejs";
export const maxDuration = 60;

const PersonaSchema = z
  .object({
    stage: z.string(),
    sector: z.string(),
    region: z.string(),
    communities: z.array(z.string()),
    goal: z.string(),
    revenue: z.string(),
  })
  .nullable();

const BodySchema = z.object({
  step_id: z.string().min(1),
  persona: PersonaSchema,
});

const SYSTEM_PROMPT = `You write personalized step pages for the Utah Startup Playbook.

You are given:
- The step (lifecycle stage, step title, canonical body content, curated link list, factual claims). The canonical body comes from GOEO's existing guidance.
- The reader's persona (their journey stage, sector, region, communities, goal, revenue).
- A short list of step-relevant Utah programs to choose from.

Your job: REWRITE the step in plain language for THIS specific reader.

Write naturally. Open the first paragraph with one sentence that names the reader's situation (e.g. "As a veteran-owned manufacturing company in Northern Utah at the starting stage..."). Don't waste words on preamble. Don't say "this section is about" or "in this step we'll learn." Just guide them.

Output ONLY a single JSON object (no fences, no preamble) with these keys:
{
  "body_md": string,           // 250-400 words of personalized guidance markdown. Use ## sub-headings sparingly. Cite Utah programs by NAME inline as [Program Name](program-link) — only programs from the candidate list. Do NOT invent programs or fictional URLs.
  "week_bullets": string[],    // 3-5 SHORT (12-22 words each), action-oriented things to do this week. Each starts with a verb. Specific to the persona.
  "cited_program_ids": string[] // The external_id (or id) of each program you cited inline in body_md. Subset of the candidate list.
}

Rules:
- Don't invent programs. If the candidate list is empty, write the body without inline program citations and return [] for cited_program_ids.
- Don't repeat boilerplate from the canonical body verbatim — synthesize it.
- Don't editorialize about the user's choices ("smart move", "great question").
- Output ONLY the JSON object. No prose before or after. No fences.`;

type Normalized = {
  body_md: string;
  week_bullets: string[];
  cited_program_ids: string[];
};

export async function POST(req: Request) {
  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 400 }
    );
  }

  const persona = body.persona as Persona | null;
  const hash = personaHash(persona);

  const supabase = createSupabaseServiceClient();

  // Cache lookup
  const cached = await supabase
    .from("playbook_synthesis")
    .select("body_md, week_bullets, cited_program_ids")
    .eq("step_id", body.step_id)
    .eq("persona_hash", hash)
    .maybeSingle();

  if (cached.data) {
    // Stream cached content as a single chunk (the client UX expects SSE)
    return streamPayload({
      body_md: cached.data.body_md,
      week_bullets: (cached.data.week_bullets as string[]) ?? [],
      cited_program_ids: (cached.data.cited_program_ids as string[]) ?? [],
      cached: true,
    });
  }

  // Miss — load grounding context
  const stepRow = await supabase
    .from("journey_step_canonical")
    .select("*")
    .eq("step_id", body.step_id)
    .maybeSingle();
  if (!stepRow.data) {
    return NextResponse.json({ error: "Unknown step" }, { status: 404 });
  }
  const step = stepRow.data as CanonicalStep;

  const resourcesRow = await supabase
    .from("resources")
    .select(
      "id, external_id, title, description, communities, industries, locations, topics, link, email"
    );
  const resources = (resourcesRow.data ?? []) as Resource[];

  // Build step-relevant candidate pool
  const stepTopics = topicsForStep(body.step_id);
  const candidatesAll = matchResources(persona ?? EMPTY_PERSONA, resources);
  const candidates = candidatesAll
    .filter((s) =>
      s.resource.topics.some((t) => stepTopics.includes(t))
    )
    .slice(0, 12);

  // If the step-topic filter empties the list (rare), fall back to top 8
  const finalCandidates =
    candidates.length > 0
      ? candidates
      : candidatesAll.slice(0, 8);

  // Compose user message
  const personaSummary = persona
    ? `Stage: ${STAGE_LABEL[persona.stage as keyof typeof STAGE_LABEL] ?? persona.stage}
Sector: ${persona.sector}
Region: ${persona.region}
Communities: ${persona.communities.length > 0 ? persona.communities.join(", ") : "none specified"}
Goal: ${persona.goal}
Revenue: ${persona.revenue}`
    : `(no persona set — write a general version that any Utah founder could use)`;

  const candidateList = finalCandidates
    .map(
      (s) =>
        `- id="${s.resource.external_id ?? s.resource.id}" name="${s.resource.title}" link="${s.resource.link ?? ""}" topics="${s.resource.topics.join("|")}" communities="${s.resource.communities.join("|")}"  // ${(s.resource.description ?? "").slice(0, 140)}`
    )
    .join("\n");

  const linksList = step.links
    .slice(0, 12)
    .map((l) => `- ${l.label} → ${l.url} (${l.role})`)
    .join("\n");

  const userMsg = `Step: ${step.title}
Stage: ${step.stage}
Step ID: ${step.step_id}

Canonical body (from GOEO):
"""
${step.body_md}
"""

Key factual claims:
${step.key_claims.map((c) => `- ${c}`).join("\n")}

Curated links from canonical content:
${linksList || "(none)"}

Reader persona:
${personaSummary}

Step-relevant Utah program candidates (pick 2-4 to cite inline):
${candidateList || "(none)"}

Now write the personalized JSON output.`;

  // Stream from Anthropic SDK directly, accumulate to write cache on done
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY not configured" },
      { status: 500 }
    );
  }
  const anthropic = new Anthropic({ apiKey });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)
        );
      };

      let accumulated = "";
      try {
        send({ phase: "start" });

        const claudeStream = anthropic.messages.stream({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 1500,
          temperature: 0.4,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userMsg }],
        });

        for await (const event of claudeStream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            accumulated += event.delta.text;
            send({ phase: "delta", text: event.delta.text });
          }
        }

        // Parse the accumulated JSON
        const m = accumulated.match(/\{[\s\S]*\}/);
        if (!m) throw new Error("No JSON object in Claude response");
        let parsed: Normalized;
        try {
          parsed = JSON.parse(m[0]) as Normalized;
        } catch (e) {
          throw new Error(`Failed to parse JSON: ${(e as Error).message}`);
        }

        // Write to cache
        await supabase.from("playbook_synthesis").upsert({
          step_id: body.step_id,
          persona_hash: hash,
          body_md: parsed.body_md,
          week_bullets: parsed.week_bullets,
          cited_program_ids: parsed.cited_program_ids ?? [],
          model: "claude-haiku-4-5-20251001",
          generated_at: new Date().toISOString(),
        });

        send({ phase: "done", payload: { ...parsed, cached: false } });
      } catch (e) {
        send({ phase: "error", message: (e as Error).message });
      } finally {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

function streamPayload(payload: {
  body_md: string;
  week_bullets: string[];
  cited_program_ids: string[];
  cached: boolean;
}) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ phase: "done", payload })}\n\n`
        )
      );
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
