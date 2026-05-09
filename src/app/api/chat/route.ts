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
  topics: z.array(z.string()),
  communities: z.array(z.string()),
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
  resources: z.array(ResourceSnippetSchema).max(40).optional().default([]),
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

const SYSTEM_PROMPT = (
  persona: z.infer<typeof PersonaContextSchema>,
  resources: z.infer<typeof ResourceSnippetSchema>[],
  startupCount: number
) => `You are the Startup State Navigator — an assistant for Utah founders + investors + job seekers, deployed by the Utah Governor's Office of Economic Opportunity (GOED).

You can help with two domains:
1. **Resources** — pick the right state-supported program from the list below.
2. **Startups + Map** — answer questions about Utah companies and filter the live map for the user.

# Tools
- \`applyMapFilters\` — apply sector / stage / region / hiring filters to the live map. Use this whenever the user asks something like "show me biotech companies" or "filter to Series A in SLC".
- \`findStartups\` — search the in-memory list of ${startupCount} Utah startups by criteria. Use this when the user asks for specific companies or counts.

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
  .slice(0, 25)
  .map(
    (r, i) =>
      `${i + 1}. **${r.title}** — ${r.description?.slice(0, 200) ?? "No description."}\n   Topics: ${r.topics.join(", ") || "—"} · Communities: ${r.communities.join(", ") || "Any"}`
  )
  .join("\n\n")}

# Style
- Be concise. Prefer short paragraphs over bullet trees.
- When you call \`applyMapFilters\`, also tell the user what you applied in plain English ("I filtered the map to Bio/Medical companies in the Wasatch Front.").
- When you cite a specific resource, name it in **bold** the first time. Never invent programs not on this list.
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
