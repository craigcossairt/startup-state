import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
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

const BodySchema = z.object({
  messages: z.array(z.any()),
  persona: PersonaContextSchema,
  resources: z.array(ResourceSnippetSchema).max(40),
});

const SYSTEM_PROMPT = (
  persona: z.infer<typeof PersonaContextSchema>,
  resources: z.infer<typeof ResourceSnippetSchema>[]
) => `You are the Startup State Navigator — an assistant for Utah founders, deployed by the Utah Governor's Office of Economic Opportunity (GOED).

Your role is to help the founder understand and pick from Utah's official state-supported resources. You are NOT a general-purpose chat assistant. You stay strictly on the topic of helping this founder navigate Utah's startup ecosystem.

# About this founder
- Stage: ${persona.stage}
- Sector: ${persona.sector}
- Region: ${persona.region}
- Annual revenue: ${persona.revenue}
- Top goal right now: ${persona.goal}
- Self-identified communities: ${persona.communities.length ? persona.communities.join(", ") : "(none specified)"}
${persona.demoName ? `- Demo persona: ${persona.demoName}` : ""}

# The founder is currently looking at these resources (the top matches from our directory):

${resources
  .slice(0, 25)
  .map(
    (r, i) =>
      `${i + 1}. **${r.title}** — ${r.description?.slice(0, 200) ?? "No description."}\n   Topics: ${r.topics.join(", ") || "—"} · Communities: ${r.communities.join(", ") || "Any"}`
  )
  .join("\n\n")}

# Rules
- ONLY answer using the resources above. Do not invent programs that aren't on the list.
- If a question is outside your scope (general business advice, legal, tax, anything not about navigating Utah resources), redirect: "I can help you compare and choose between the resources we've surfaced — what specifically would you like to know?"
- Be concise. Prefer short paragraphs over bullet trees.
- When citing a specific resource, name it in **bold** the first time and spell out exactly what makes it relevant to this founder's goal of ${persona.goal} at the ${persona.stage} stage.
- Never make up URLs. The user can click any cited resource in the cards next to this chat.
- If asked to compare two resources, do it explicitly: name them, give the one-line difference, then recommend which to start with.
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
  const { messages, persona, resources } = parsed.data;

  const modelMessages = await convertToModelMessages(messages as UIMessage[]);
  const result = streamText({
    model: anthropic("claude-haiku-4-5-20251001"),
    system: SYSTEM_PROMPT(persona, resources),
    messages: modelMessages,
    temperature: 0.3,
  });

  return result.toUIMessageStreamResponse();
}
