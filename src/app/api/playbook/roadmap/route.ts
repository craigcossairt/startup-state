/**
 * POST /api/playbook/roadmap
 *
 * Body: { persona: Persona }
 *
 * Returns: { plan, summary, fromCache } where plan is a 4-week
 * personalized action plan keyed to the user's persona and grounded
 * on the GOEO program catalog + Playbook step library.
 *
 * Cache-keyed on a hash of the persona. Subsequent identical
 * personas hit cache (sub-200ms response). Misses generate via
 * Claude Haiku 4.5 grounded on the resource catalog and journey
 * step content.
 */
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { personaHash } from "@/lib/playbook";
import { matchResources, type Resource } from "@/lib/matching";
import {
  EMPTY_PERSONA,
  STAGE_LABEL,
  type Persona,
} from "@/lib/persona";

export const runtime = "nodejs";
export const maxDuration = 30;

const PersonaSchema = z.object({
  stage: z.string(),
  sector: z.string(),
  region: z.string(),
  communities: z.array(z.string()),
  goal: z.string(),
  revenue: z.string(),
});

const BodySchema = z.object({
  persona: PersonaSchema,
});

type Action = {
  text: string;
  href?: string;
  rationale?: string;
};

type WeekPlan = {
  week: number;
  focus: string;
  actions: Action[];
};

type Roadmap = {
  summary: string;
  plan: WeekPlan[];
};

const SYSTEM_PROMPT = `You are creating a 4-week personalized roadmap for a Utah founder, grounded on GOEO's authored resource catalog and Playbook step library.

The user gives you their persona; you produce a JSON object of the form:

{
  "summary": string,            // 1-2 sentences. Specific to this persona, not generic. Names what they should focus on this month.
  "plan": [
    {
      "week": 1,
      "focus": string,          // 4-7 word headline for the week
      "actions": [
        { "text": string, "href"?: string, "rationale"?: string }
      ]
    },
    ... (4 weeks total)
  ]
}

Rules:
- 4 weeks. Each week has 2-3 actions. Total 8-12 actions across the month.
- ACTIONS MUST BE SPECIFIC. "Talk to 5 manufacturing buyers in Salt Lake County by Friday" beats "Do customer discovery."
- ACTIONS THAT MAP TO A PLAYBOOK STEP must include the href (e.g. /playbook/starting/business-validation). Format: /playbook/<stage>/<step_id>
- ACTIONS THAT MAP TO A SPECIFIC GOEO PROGRAM should mention the program by name in the action text (no href; the user can click through from the chat or step page).
- Don't invent programs. Only mention programs from the catalog given below.
- Don't invent step IDs — use only the ones from the journey list below.
- Skip actions for stages clearly outside the user's lifecycle (e.g. don't tell a Closing-stage user to "validate your idea").
- Persona communities (Veteran, Student, Woman-owned, etc.) MUST be reflected — call out community-specific programs they qualify for.
- "rationale" is optional one-liner explaining why THIS specific action is right for THIS persona. Skip it for actions where the focus alone is self-explanatory.

Output ONLY the JSON. No fences, no preamble.`;

export async function POST(req: Request) {
  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }

  const persona = body.persona as Persona;
  const hash = personaHash(persona);
  const supabase = createSupabaseServiceClient();

  // Cache lookup
  const cached = await supabase
    .from("playbook_roadmap")
    .select("body_json, generated_at")
    .eq("persona_hash", hash)
    .maybeSingle();

  if (cached.data) {
    return NextResponse.json({
      ...(cached.data.body_json as Roadmap),
      personaHash: hash,
      fromCache: true,
      generatedAt: cached.data.generated_at,
    });
  }

  // Cache miss — generate
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY not configured" },
      { status: 500 }
    );
  }
  const anthropic = new Anthropic({ apiKey });

  // Pull grounding data
  const [resourcesQ, journeyQ] = await Promise.all([
    supabase
      .from("resources")
      .select(
        "id, external_id, title, description, communities, industries, locations, topics, link, email"
      ),
    supabase
      .from("journey_step_canonical")
      .select("step_id, stage, step_index, title, key_claims")
      .order("stage")
      .order("step_index"),
  ]);
  const resources = (resourcesQ.data ?? []) as Resource[];
  const journey = (journeyQ.data ?? []) as {
    step_id: string;
    stage: string;
    step_index: number;
    title: string;
    key_claims: string[];
  }[];

  // Sort resources by persona match so the most relevant lead the prompt
  const matched = matchResources(persona ?? EMPTY_PERSONA, resources)
    .slice(0, 50)
    .map((s) => s.resource);

  const personaSummary = `Stage: ${
    STAGE_LABEL[persona.stage as keyof typeof STAGE_LABEL] ?? persona.stage
  } · Sector: ${persona.sector} · Region: ${persona.region} · Communities: ${
    persona.communities.length > 0 ? persona.communities.join(", ") : "(none)"
  } · Goal: ${persona.goal} · Revenue: ${persona.revenue}`;

  const userMsg = `Persona:
${personaSummary}

Top 50 GOEO programs (sorted by persona match):
${matched
  .map(
    (r, i) =>
      `${i + 1}. ${r.title} — ${(r.description ?? "").slice(0, 160)} (topics: ${
        (r.topics ?? []).join(", ") || "—"
      })`
  )
  .join("\n")}

Playbook step library (use these step IDs in href values):
${journey
  .map((s) => `- ${s.stage}/${s.step_id} — ${s.title}: ${s.key_claims[0] ?? ""}`)
  .join("\n")}

Now produce the JSON roadmap.`;

  let parsed: Roadmap;
  try {
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2500,
      temperature: 0.3,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMsg }],
    });
    let raw = "";
    for (const block of resp.content) {
      if (block.type === "text") raw += block.text;
    }
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("No JSON in roadmap response");
    parsed = JSON.parse(m[0]) as Roadmap;
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    );
  }

  // Cache writeback
  await supabase.from("playbook_roadmap").upsert({
    persona_hash: hash,
    persona_summary: personaSummary,
    body_json: parsed,
    model: "claude-haiku-4-5-20251001",
    generated_at: new Date().toISOString(),
  });

  return NextResponse.json({
    ...parsed,
    personaHash: hash,
    fromCache: false,
  });
}
