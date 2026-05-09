/**
 * POST /api/playbook/infer-persona
 *
 * Body: { text: string }
 *
 * Returns: 200 OK with { persona: { stage, sector, region, communities, goal, revenue }, missing: string[] }
 *   - Each persona field is either a valid enum value or null.
 *   - `missing` enumerates the field names Claude couldn't infer with
 *     reasonable confidence.
 *
 * On the client, partial fields are committed; missing fields render
 * as "?" pills the user must confirm before saving (per Q11).
 */
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import {
  COMMUNITIES,
  GOALS,
  REGIONS,
  REVENUES,
  SECTORS,
  STAGES,
} from "@/lib/persona";

export const runtime = "nodejs";
export const maxDuration = 20;

const BodySchema = z.object({
  text: z.string().min(2).max(500),
});

const SYSTEM_PROMPT = `You map a one-line description of a Utah business to a structured persona.

The persona has six fields, each must be one of the listed enum values OR null when you cannot tell from the text.

stage:        ${JSON.stringify(STAGES)}
sector:       ${JSON.stringify(SECTORS)}
region:       ${JSON.stringify(REGIONS)}
communities:  ${JSON.stringify(COMMUNITIES)} (zero-or-more, return as an array of selected values; [] if none mentioned)
goal:         ${JSON.stringify(GOALS)}
revenue:      ${JSON.stringify(REVENUES)}

Region mapping:
- Wasatch Front = Salt Lake County, Utah County, Davis County, Weber County, Tooele
- Northern Utah = Cache, Box Elder, Rich, Morgan
- Southern Utah = Washington (St George), Iron, Beaver, Garfield, Kane
- Rural = anywhere else (Uintah, Sanpete, Sevier, Carbon, Emery, San Juan, Wayne, Summit, Wasatch County, etc.)

Stage mapping (lifecycle, NOT funding round):
- Thinking = considering / exploring / not yet committed
- Starting = building product, registering, finding first customers
- Growing = revenue is consistent, scaling operations, hiring
- Closing = winding down, selling, exiting

Output ONLY a single JSON object (no fences, no explanation):
{
  "stage":      string | null,
  "sector":     string | null,
  "region":     string | null,
  "communities": string[],
  "goal":       string | null,
  "revenue":    string | null
}

Rules:
- Use NULL when the text gives no clear signal. Don't guess.
- "veteran-owned", "women-owned", etc. → matching community array entry. If they say "I'm a student" → ["Student"]. Multi-select OK.
- "saas" / "software" → Software. "fintech" / "banking app" → FinTech. "biotech" / "medical device" → BioMedical. Etc.
- "$500k revenue" → "<$1M". "$5M revenue" → "$1M-$10M". "no revenue yet" → "Pre-revenue".
- If they don't mention a goal, return null (don't default to "Just exploring").
- Output ONLY the JSON. No prose.`;

type Inferred = {
  stage: string | null;
  sector: string | null;
  region: string | null;
  communities: string[];
  goal: string | null;
  revenue: string | null;
};

function sanitize(raw: Inferred) {
  // Strict-allow each field against its enum so we never return junk
  const stage = (STAGES as readonly string[]).includes(raw.stage as string)
    ? raw.stage
    : null;
  const sector = (SECTORS as readonly string[]).includes(raw.sector as string)
    ? raw.sector
    : null;
  const region = (REGIONS as readonly string[]).includes(raw.region as string)
    ? raw.region
    : null;
  const communities = Array.isArray(raw.communities)
    ? raw.communities.filter((c) =>
        (COMMUNITIES as readonly string[]).includes(c)
      )
    : [];
  const goal = (GOALS as readonly string[]).includes(raw.goal as string)
    ? raw.goal
    : null;
  const revenue = (REVENUES as readonly string[]).includes(raw.revenue as string)
    ? raw.revenue
    : null;
  return { stage, sector, region, communities, goal, revenue };
}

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

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY not configured" },
      { status: 500 }
    );
  }
  const anthropic = new Anthropic({ apiKey });

  try {
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: body.text }],
    });

    let parsed: Inferred | null = null;
    for (const block of resp.content) {
      if (block.type !== "text") continue;
      const m = block.text.match(/\{[\s\S]*\}/);
      if (!m) continue;
      try {
        parsed = JSON.parse(m[0]) as Inferred;
        break;
      } catch {
        // try next block
      }
    }
    if (!parsed) {
      return NextResponse.json(
        { error: "Could not parse persona inference" },
        { status: 500 }
      );
    }

    const persona = sanitize(parsed);
    const missing: string[] = [];
    if (!persona.stage) missing.push("stage");
    if (!persona.sector) missing.push("sector");
    if (!persona.region) missing.push("region");
    if (!persona.goal) missing.push("goal");
    if (!persona.revenue) missing.push("revenue");

    return NextResponse.json({ persona, missing });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    );
  }
}
