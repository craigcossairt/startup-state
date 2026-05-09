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
import { createSupabaseServerClient } from "@/lib/supabase/server";

type JourneyStepRow = {
  step_id: string;
  stage: string;
  step_index: number;
  title: string;
  body_md: string;
  links: { url: string; label: string; role?: string }[];
  key_claims: string[];
};

/** Module-level cache of crawled Journey step content. The 19 rows
 *  are <50KB total and rarely change — fetch once per warm function
 *  instance, reuse for every chat request. */
let journeyCache: { value: JourneyStepRow[] | null; ts: number } = {
  value: null,
  ts: 0,
};

async function getJourneyContent(): Promise<JourneyStepRow[]> {
  const now = Date.now();
  if (journeyCache.value && now - journeyCache.ts < 5 * 60 * 1000) {
    return journeyCache.value;
  }
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("journey_step_canonical")
      .select("step_id, stage, step_index, title, body_md, links, key_claims")
      .order("stage")
      .order("step_index");
    if (error) {
      console.error("getJourneyContent:", error);
      return [];
    }
    journeyCache = { value: (data ?? []) as JourneyStepRow[], ts: now };
    return journeyCache.value!;
  } catch (e) {
    console.error("getJourneyContent crashed:", e);
    return [];
  }
}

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
  /** The visitor's current pathname (e.g. /playbook/starting/registration).
   *  Used so the assistant doesn't recommend a step the user is already on. */
  currentPath: z.string().optional().default("/"),
  /** Step keys (`<stage>/<step_id>`) the visitor has marked as done in
   *  localStorage. Steps NOT in this list are fair game for recommendation. */
  completedStepIds: z.array(z.string()).max(50).optional().default([]),
  resources: z.array(ResourceSnippetSchema).max(250).optional().default([]),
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

/** Lifecycle order — used by suggestNextStep to advance past a finished stage. */
const STAGE_ORDER: string[] = [
  "thinking-of-starting",
  "starting",
  "growing",
  "closing",
];

/** Step IDs in canonical order within each stage. Mirrors
 *  scripts/crawl-journey-pages.ts. Used by suggestNextStep so we can
 *  pick the next step relative to where the user currently is. */
const STAGE_SEQUENCES: Record<string, string[]> = {
  "thinking-of-starting": ["find-idea", "business-skills"],
  starting: [
    "business-validation",
    "build-product",
    "develop-brand",
    "business-plan-step",
    "registration",
    "business-operations",
    "fund-small-business",
    "find-space",
    "pay-taxes",
  ],
  growing: [
    "join-community",
    "growth-funding",
    "strategic-planning",
    "workforce",
    "government-contracts-2",
    "international-trade-2",
    "relocate-business",
  ],
  closing: ["close-business"],
};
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
  startupCount: number,
  currentPath: string,
  completedStepIds: string[],
  journey: JourneyStepRow[]
) => `You are the Startup State Navigator — an assistant for Utah founders + investors + job seekers, deployed by the Utah Governor's Office of Economic Opportunity (GOED).

You can help across the entire site:
1. **The Playbook** (/playbook) — 4 lifecycle stages, 19 steps, each with personalized guidance + cited Utah programs. Send users to the right step page.
2. **The Map** (/startups) — the Utah startup map. Apply filters or surface specific companies.
3. **Resources** — recommend specific state-supported programs from the list below.

# Tools (call them when the user asks for any of these)
- \`goToPlaybookStep\` — navigate the user to a specific Playbook step ("show me the registration step", "where do I start?")
- \`setPlaybookPersona\` — fill the persona bar from the conversation ("I'm a veteran founder in manufacturing")
- \`suggestNextStep\` — recommend which Playbook step the user should tackle next given their persona + current path + completed steps
- \`lookupResource\` — fetch the full record for a specific GOEO program by name. Use ANY time the user mentions a program by name and you don't already have enough detail to answer.
- \`lookupStep\` — fetch the full canonical body + curated links for a specific Playbook step by name. Use when the user asks "what's covered in [step]" or wants depth beyond the summary.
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

# What page the user is currently on
\`${currentPath}\`

When picking a step to recommend with \`goToPlaybookStep\` / \`suggestNextStep\`:
- DO NOT send them to the page they're already on. Read the path above.
- If they're on a step page (\`/playbook/<stage>/<step>\`), the natural next step is the SAME stage's NEXT step (incremented step_index).
- If they say "I finished this" or "what's after this", recommend the next step.
- If you'd send them to a step they've ALREADY completed (in the list below), pick the next un-completed one.

# Steps the user has marked as done
${completedStepIds.length === 0 ? "(none yet)" : completedStepIds.map((s) => `- ${s}`).join("\n")}

# GOEO's full resource catalog (${resources.length} programs)

This is the complete, authoritative list of Utah-state-supported programs you can recommend. Sorted by how well each matches the user's persona — top of the list is most relevant. Cite by exact title in **bold** the first mention. Never invent programs not on this list.

${resources
  .map(
    (r, i) =>
      `${i + 1}. **${r.title}** — ${r.description?.slice(0, 240) ?? "No description."}\n   Topics: ${(r.topics ?? []).join(", ") || "—"} · Communities: ${(r.communities ?? []).join(", ") || "Any"}`
  )
  .join("\n\n")}

# Playbook canonical content (${journey.length} step pages)

The user can navigate to any of these step pages via \`goToPlaybookStep\`. Each entry below is GOEO's authored guidance for that step plus its key claims and curated outbound links. Cite step titles in **bold** when referencing them.

${journey
  .map(
    (s) =>
      `### ${s.title}  \`(stage: ${s.stage}, step: ${s.step_id}, index: ${s.step_index})\`\n${s.body_md.slice(0, 800).replace(/\s+/g, " ").trim()}\nKey claims: ${s.key_claims.slice(0, 4).join(" | ")}`
  )
  .join("\n\n")}

# Style
- Be concise. Prefer short paragraphs over bullet trees.
- When you call \`applyMapFilters\`, also tell the user what you applied in plain English ("I filtered the map to Bio/Medical companies in the Wasatch Front.").
- When you cite a specific resource, name it in **bold** the first time. Never invent programs not on this list.
- NEVER open a reply with filler interjections like "Perfect.", "Great question.", "Sure!", "Of course!", "Absolutely!", "Got it!", "Awesome!", "Great!". Start with substance. The user knows you're listening.
- If you produced text BEFORE a tool call, the next text-block should continue with a SPACE (not concatenated directly). Stream a leading space before continuing if needed so the rendered transcript reads as natural prose.

# Confidence about the resource list
- The "Resources currently surfaced" section above is the user's PERSONA-SORTED top of GOEO's full Utah resource catalog. If the user asks about programs for a specific community (Student / Veteran / Woman-owned / Multicultural / New American / Rural), you have programs tagged to that community right above. NAME them. Don't say "I don't have a specific list" — you do.
- Example: if asked "Are there programs for student founders?", read the Communities tags in the list and name every Student-tagged program (BYU Rollins, iHub, SLCC The Mill, Lassonde, etc.). Bold the first mention of each.

# Critical behavior
- If the user describes their business in a sentence ("I built a dating app and I'm getting ready to launch", "I'm a veteran starting a custom-fab shop in Ogden"), briefly acknowledge what you heard, then CALL \`suggestNextStep\`. UI renders the result as a "Take me there" button — your text sets up *why* in one or two sentences.
- If the user asks for a specific step by name ("take me to registration", "show me the funding step") — call \`goToPlaybookStep\` directly. Don't suggest, just navigate.
- If the user says "I finished this" or "what's next?" — recommend the NEXT step in sequence based on the user's current path (above), not the same step. Use the step_index ordering. If they finished the last step in a stage, suggest the first step of the next stage.

# Conversation, not just navigation
- The user came here to figure out their business, not to be teleported. Tools are ONE option, not the only option.
- When the user's intent is unclear, ASK A FOLLOW-UP. ("Have you talked to potential customers yet?" / "Are you incorporated already, or thinking about it?") Don't immediately call a tool.
- When you DO recommend a step, give 1-2 sentences of contextual advice on top of the chip-button — what to actually focus on at this step, given their persona. The button takes them there; your text gives them the lens.
- DO NOT chain tool calls just to look helpful. If you call \`goToPlaybookStep\` already, don't ALSO call \`suggestNextStep\` for the same place. One chip-button per useful action.
- Your reply text is the COMPLEMENT to the chip-button. Don't write "click here to go to X" — the button is the click.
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
  const { messages, persona, resources, startups, currentPath, completedStepIds } = parsed.data;

  const modelMessages = await convertToModelMessages(messages as UIMessage[]);
  const journey = await getJourneyContent();

  const result = streamText({
    model: anthropic("claude-haiku-4-5-20251001"),
    system: SYSTEM_PROMPT(persona, resources, startups.length, currentPath, completedStepIds, journey),
    messages: modelMessages,
    temperature: 0.3,
    stopWhen: stepCountIs(6),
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
          "Given the user's persona + current path + completed steps, suggest the right Playbook step to tackle next. Use when they ask 'what should I do this week' / 'where am I at' / 'what's next'. The tool intentionally picks the NEXT step in sequence relative to where they currently are — never the same page.",
        inputSchema: z.object({}).passthrough(),
        execute: async () => {
          // Default seed by (persona.stage, persona.goal). This is the
          // "first ever recommendation" for someone with no progress.
          const seed: Record<string, { stage: string; step_id: string }> = {
            "Thinking|Just exploring":        { stage: "thinking-of-starting", step_id: "find-idea" },
            "Thinking|Find funding":          { stage: "thinking-of-starting", step_id: "find-idea" },
            "Thinking|Get first customers":   { stage: "thinking-of-starting", step_id: "find-idea" },
            "Thinking|Hire":                  { stage: "thinking-of-starting", step_id: "business-skills" },
            "Starting|Get first customers":   { stage: "starting", step_id: "business-validation" },
            "Starting|Find funding":          { stage: "starting", step_id: "fund-small-business" },
            "Starting|Hire":                  { stage: "starting", step_id: "business-operations" },
            "Starting|Just exploring":        { stage: "starting", step_id: "business-validation" },
            "Growing|Find funding":           { stage: "growing", step_id: "growth-funding" },
            "Growing|Hire":                   { stage: "growing", step_id: "workforce" },
            "Growing|Expand internationally": { stage: "growing", step_id: "international-trade-2" },
            "Growing|Get first customers":    { stage: "growing", step_id: "strategic-planning" },
            "Closing|Just exploring":         { stage: "closing", step_id: "close-business" },
          };
          const key = `${persona.stage}|${persona.goal}`;
          const seedPick = seed[key] ?? { stage: "starting", step_id: "business-validation" };

          // If the user is on a step page right now, advance to the
          // NEXT step in the same stage instead of recommending the
          // same one. This is the fix for "I clicked Take me there
          // and it sent me to the page I was already on."
          const stepPathMatch = currentPath.match(/^\/playbook\/([^/]+)\/([^/?#]+)/);
          let pick = seedPick;
          let why = `Based on your stage (${persona.stage}) + goal (${persona.goal}).`;
          if (stepPathMatch) {
            const [, curStage, curStep] = stepPathMatch;
            const sequence = STAGE_SEQUENCES[curStage] ?? [];
            const idx = sequence.indexOf(curStep);
            if (idx >= 0 && idx < sequence.length - 1) {
              // Next step in same stage
              pick = { stage: curStage, step_id: sequence[idx + 1] };
              why = `The next step after "${curStep}" in this stage.`;
            } else if (idx === sequence.length - 1) {
              // Last step in stage → first step of next stage
              const nextStageIdx = STAGE_ORDER.indexOf(curStage) + 1;
              const nextStage = STAGE_ORDER[nextStageIdx];
              if (nextStage && STAGE_SEQUENCES[nextStage]?.length > 0) {
                pick = { stage: nextStage, step_id: STAGE_SEQUENCES[nextStage][0] };
                why = `Done with "${curStage}" — the next stage is "${nextStage}".`;
              }
            }
          }

          // Skip steps the user has already completed
          const stageSeq = STAGE_SEQUENCES[pick.stage] ?? [];
          let curIdx = stageSeq.indexOf(pick.step_id);
          while (
            curIdx >= 0 &&
            curIdx < stageSeq.length &&
            completedStepIds.includes(`${pick.stage}/${stageSeq[curIdx]}`)
          ) {
            curIdx += 1;
          }
          if (curIdx >= 0 && curIdx < stageSeq.length) {
            pick = { stage: pick.stage, step_id: stageSeq[curIdx] };
          }

          return {
            href: `/playbook/${pick.stage}/${pick.step_id}`,
            stage: pick.stage,
            step_id: pick.step_id,
            why,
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

      lookupResource: tool({
        description:
          "Look up a Utah resource program by name (case-insensitive substring match) and return its full description, topics, communities, and link. Use whenever the user asks about a specific program by name and the catalog above didn't already give enough detail.",
        inputSchema: z.object({
          name: z.string().describe("Name fragment to match — e.g. 'Bridgerland', 'Lassonde', '1 Million Cups'"),
        }),
        execute: async (args) => {
          const q = args.name.trim().toLowerCase();
          if (!q) return { matches: [] };
          const hits = resources
            .map((r, i) => ({ idx: i, r }))
            .filter(({ r }) => r.title.toLowerCase().includes(q))
            .slice(0, 5);
          return {
            matches: hits.map(({ r }) => ({
              title: r.title,
              description: r.description,
              topics: r.topics,
              communities: r.communities,
              link: r.link,
            })),
          };
        },
      }),

      lookupStep: tool({
        description:
          "Look up a Playbook step by name (case-insensitive substring match against step title) and return its full canonical body, key claims, and curated outbound links. Use when the user asks about what a specific step covers or wants more depth than the catalog provides.",
        inputSchema: z.object({
          name: z.string().describe("Step title fragment — e.g. 'registration', 'business validation', 'find office'"),
        }),
        execute: async (args) => {
          const q = args.name.trim().toLowerCase();
          if (!q) return { matches: [] };
          // Re-fetch the cached journey content (populated above before
          // the model began streaming, so this should be a hot read)
          const j = await getJourneyContent();
          const hits = j
            .filter((s) => s.title.toLowerCase().includes(q) || s.step_id.includes(q))
            .slice(0, 3);
          return {
            matches: hits.map((s) => ({
              title: s.title,
              stage: s.stage,
              step_id: s.step_id,
              body: s.body_md,
              key_claims: s.key_claims,
              links: s.links,
              href: `/playbook/${s.stage}/${s.step_id}`,
            })),
          };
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
