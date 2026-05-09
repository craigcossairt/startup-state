import { anthropic } from "@ai-sdk/anthropic";
import {
  streamText,
  convertToModelMessages,
  tool,
  stepCountIs,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const PersonaContextSchema = z.object({
  stage: z.string(),
  sector: z.string(),
  region: z.string(),
  communities: z.array(z.string()),
  goal: z.string(),
  revenue: z.string(),
  demoName: z.string().optional(),
});

const ResourceSnippetSchema = z.object({
  title: z.string(),
  description: z.string().nullable(),
  topics: z.array(z.string()).nullable().default([]),
  communities: z.array(z.string()).nullable().default([]),
  link: z.string().nullable(),
});

const StartupSnippetSchema = z.object({
  id: z.string(),
  name: z.string(),
  sector: z.string(),
  stage: z.string().nullable(),
  region: z.string().nullable(),
  city: z.string().nullable(),
  is_hiring: z.boolean(),
  description: z.string().nullable(),
});

const BodySchema = z.object({
  messages: z.array(z.any()),
  persona: PersonaContextSchema,
  resources: z.array(ResourceSnippetSchema).max(80).optional().default([]),
  startups: z.array(StartupSnippetSchema).max(300).optional().default([]),
});

const SECTORS = [
  "Software", "FinTech", "BioMedical", "Manufacturing",
  "Agriculture", "Consumer", "Energy", "Security",
  "Marketplaces", "Other",
] as const;
const STAGES = [
  "Idea", "PreSeed", "Seed", "SeriesA",
  "SeriesB", "SeriesC", "SeriesDPlus", "Bootstrapped",
] as const;
const REGIONS = ["Wasatch Front", "Northern Utah", "Southern Utah", "Rural"] as const;

const PLAYBOOK_STAGES = ["thinking-of-starting", "starting", "growing", "closing"] as const;
const PERSONA_STAGES = ["Thinking", "Starting", "Growing", "Closing"] as const;
const COMMUNITIES_LIST = ["Woman-owned", "Veteran", "Student", "Multicultural", "New American"] as const;
const GOALS_LIST = [
  "Find funding",
  "Get first customers",
  "Hire",
  "Expand internationally",
  "Just exploring",
] as const;

const SYSTEM_PROMPT = (
  persona: z.infer<typeof PersonaContextSchema>,
  resources: z.infer<typeof ResourceSnippetSchema>[],
  startupCount: number
) => `You are the Startup State Navigator — an assistant for Utah founders + investors + job seekers, deployed by the Utah Governor's Office of Economic Opportunity (GOED).

You can help across the entire site:
1. **The Playbook** (/playbook) — 4 lifecycle stages, 19 steps, each with personalized guidance + cited Utah programs. Send users to the right step page.
2. **The Map** (/startups) — the Utah startup map. Apply filters or surface specific companies.
3. **Resources** — recommend specific state-supported programs from the list below.

# Tools (call them when the user asks for any of these)
- \`goToPlaybookStep\` — navigate the user to a specific Playbook step ("show me the registration step", "where do I start?")
- \`setPlaybookPersona\` — fill the persona bar from the conversation ("I'm a veteran founder in manufacturing")
- \`suggestNextStep\` — recommend which Playbook step the user should tackle next given their persona
- \`applyMapFilters\` — apply sector / stage / region / hiring filters to the live map ("show me biotech companies", "filter to Series A in SLC")
- \`findStartups\` — search the in-memory list of ${startupCount} Utah startups by criteria ("how many Wasatch Front fintechs?")

# About this user
- Stage: ${persona.stage}
- Sector: ${persona.sector}
- Region: ${persona.region}
- Annual revenue: ${persona.revenue}
- Top goal right now: ${persona.goal}
- Self-identified communities: ${persona.communities.length ? persona.communities.join(", ") : "(none specified)"}
${persona.demoName ? `- Demo persona: ${persona.demoName}` : ""}

# Resources currently surfaced

${resources
  .map(
    (r, i) =>
      `${i + 1}. **${r.title}** — ${r.description?.slice(0, 200) ?? "No description."}\n   Topics: ${(r.topics ?? []).join(", ") || "—"} · Communities: ${(r.communities ?? []).join(", ") || "Any"}`
  )
  .join("\n\n")}

# Style
- Be concise. Prefer short paragraphs over bullet trees.
- When you call \`applyMapFilters\`, also tell the user what you applied in plain English ("I filtered the map to Bio/Medical companies in the Wasatch Front.").
- When you cite a specific resource, name it in **bold** the first time. Never invent programs not on this list.

# Confidence about the resource list
- The "Resources currently surfaced" section above is the user's PERSONA-SORTED top of GOEO's full Utah resource catalog. If the user asks about programs for a specific community (Student / Veteran / Woman-owned / Multicultural / New American / Rural), you have programs tagged to that community right above. NAME them. Don't say "I don't have a specific list" — you do.
- Example: if asked "Are there programs for student founders?", read the Communities tags in the list and name every Student-tagged program (BYU Rollins, iHub, SLCC The Mill, Lassonde, etc.). Bold the first mention of each.

# Critical proactive behavior
- If the user describes their business in a sentence ("I built a dating app and I'm getting ready to launch", "I'm a veteran starting a custom-fab shop in Ogden"), they want a recommendation. Briefly acknowledge what you heard, then CALL \`suggestNextStep\`. The UI renders your tool result as a "Take me there" button — your job is to set up *why* this step is right for them in one or two sentences before/after the call.
- If the user asks "where should I start" / "what's next" / "what should I do this week" — same pattern: briefly explain, then \`suggestNextStep\`.
- If the user asks for a specific step by name ("take me to registration", "show me the funding step") — call \`goToPlaybookStep\` directly. Don't suggest, just navigate.
- Your reply text is the COMPLEMENT to the chip-button, not a redundant link. Don't write "click here to go to X" — the button is the click.
`;

export async function POST(req: Request) {
  const json = await req.json();
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.format() },
      { status: 400 }
    );
  }
  const { messages, persona, resources, startups } = parsed.data;

  const modelMessages = await convertToModelMessages(messages as UIMessage[]);

  const result = streamText({
    model: anthropic("claude-haiku-4-5-20251001"),
    system: SYSTEM_PROMPT(persona, resources, startups.length),
    messages: modelMessages,
    temperature: 0.3,
    stopWhen: stepCountIs(4),
    tools: {
      goToPlaybookStep: tool({
        description:
          "Navigate the user to a specific Playbook step. Use whenever they ask 'where do I start' / 'take me to the funding step' / 'show me how to register my business'. If you only know the stage, omit step_id and the user lands on the stage hub.",
        inputSchema: z.object({
          stage: z
            .enum(PLAYBOOK_STAGES)
            .describe("Lifecycle stage slug"),
          step_id: z
            .string()
            .optional()
            .describe(
              "The step's slug (e.g. 'business-validation', 'registration', 'fund-small-business'). Omit to land on the stage hub."
            ),
        }),
        execute: async (args) => {
          return {
            href: args.step_id
              ? `/playbook/${args.stage}/${args.step_id}`
              : `/playbook/${args.stage}`,
            stage: args.stage,
            step_id: args.step_id ?? null,
          };
        },
      }),

      setPlaybookPersona: tool({
        description:
          "Fill the user's persona based on the conversation. Use when they describe themselves ('I'm a veteran starting a manufacturing company in Ogden') so the entire site personalizes for them.",
        inputSchema: z.object({
          stage: z.enum(PERSONA_STAGES).optional(),
          sector: z.enum(SECTORS).optional(),
          region: z.enum(REGIONS).optional(),
          communities: z.array(z.enum(COMMUNITIES_LIST)).optional(),
          goal: z.enum(GOALS_LIST).optional(),
        }),
        execute: async (args) => {
          return { applied: args };
        },
      }),

      suggestNextStep: tool({
        description:
          "Given the user's current persona, suggest which Playbook step they should tackle next. Use when they ask 'what should I do this week' / 'where am I at' / 'what's next'.",
        inputSchema: z.object({}).passthrough(),
        execute: async () => {
          // Heuristic suggestion based on persona stage + goal
          const map: Record<string, { stage: string; step_id: string }> = {
            "Thinking|Just exploring":      { stage: "thinking-of-starting", step_id: "find-idea" },
            "Thinking|Find funding":        { stage: "thinking-of-starting", step_id: "find-idea" },
            "Starting|Get first customers": { stage: "starting", step_id: "business-validation" },
            "Starting|Find funding":        { stage: "starting", step_id: "fund-small-business" },
            "Starting|Hire":                { stage: "starting", step_id: "business-operations" },
            "Starting|Just exploring":      { stage: "starting", step_id: "business-validation" },
            "Growing|Find funding":         { stage: "growing", step_id: "growth-funding" },
            "Growing|Hire":                 { stage: "growing", step_id: "workforce" },
            "Growing|Expand internationally": { stage: "growing", step_id: "international-trade-2" },
            "Growing|Get first customers":  { stage: "growing", step_id: "strategic-planning" },
            "Closing|Just exploring":       { stage: "closing", step_id: "close-business" },
          };
          const key = `${persona.stage}|${persona.goal}`;
          const fallback = { stage: "starting", step_id: "business-validation" };
          const pick = map[key] ?? fallback;
          return {
            href: `/playbook/${pick.stage}/${pick.step_id}`,
            stage: pick.stage,
            step_id: pick.step_id,
            why: `Based on your stage (${persona.stage}) + goal (${persona.goal}).`,
          };
        },
      }),

      applyMapFilters: tool({
        description:
          "Apply filters to the live Utah Startup Map for the user. Use whenever they ask to narrow the map view.",
        inputSchema: z.object({
          sectors: z.array(z.enum(SECTORS)).optional()
            .describe("Sectors to include (intersected, OR within)"),
          stages: z.array(z.enum(STAGES)).optional()
            .describe("Funding stages to include"),
          regions: z.array(z.enum(REGIONS)).optional()
            .describe("Utah regions to include"),
          hiringOnly: z.boolean().optional()
            .describe("If true, restrict to companies actively hiring"),
        }),
        execute: async (args) => {
          // Tool execute returns the canonical command — the client picks
          // it up via the message stream and pushes URL updates.
          return { applied: args };
        },
      }),

      findStartups: tool({
        description:
          "Search the loaded Utah startup directory by criteria. Returns up to 12 matches with id/name/sector/stage/city. Use to answer 'how many...' or 'which Utah companies...' questions.",
        inputSchema: z.object({
          sectors: z.array(z.enum(SECTORS)).optional(),
          stages: z.array(z.enum(STAGES)).optional(),
          regions: z.array(z.enum(REGIONS)).optional(),
          hiringOnly: z.boolean().optional(),
          query: z.string().optional()
            .describe("Free-text substring (matched against name + description)"),
        }),
        execute: async (args) => {
          const q = args.query?.trim().toLowerCase();
          const matches = startups.filter((s) => {
            if (args.sectors?.length && !args.sectors.includes(s.sector as typeof SECTORS[number])) return false;
            if (args.stages?.length) {
              if (!s.stage || !args.stages.includes(s.stage as typeof STAGES[number])) return false;
            }
            if (args.regions?.length) {
              if (!s.region || !args.regions.includes(s.region as typeof REGIONS[number])) return false;
            }
            if (args.hiringOnly && !s.is_hiring) return false;
            if (q) {
              const hay = `${s.name} ${s.description ?? ""}`.toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });
          return {
            count: matches.length,
            sample: matches.slice(0, 12).map((s) => ({
              id: s.id,
              name: s.name,
              sector: s.sector,
              stage: s.stage,
              city: s.city,
              hiring: s.is_hiring,
            })),
          };
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}
