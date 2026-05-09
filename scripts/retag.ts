/**
 * AI re-tagging — uses Claude to replace the noisy `industries` and
 * `topics` arrays on each Resource with focused, accurate tags
 * derived from the description.
 *
 * Why: per CONTEXT.md, the source spreadsheet tags ~85% of resources
 * with all 10 industries. We replace those defaults with 0-3 industry
 * tags that actually apply.
 *
 * Run: pnpm tsx scripts/retag.ts
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const apiKey = process.env.ANTHROPIC_API_KEY!;
if (!url || !key || !apiKey) {
  console.error("Missing env vars:", {
    url: !!url,
    key: !!key,
    apiKey: !!apiKey,
  });
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anthropic = new Anthropic({ apiKey });

const INDUSTRIES = [
  "Aerospace and Defense",
  "Agriculture",
  "Arts and Entertainment and Recreation",
  "Consumer Packaged Goods",
  "Financial Services",
  "Hospitality and Food Services",
  "Life Sciences and Healthcare",
  "Manufacturing",
  "Other",
  "Software and Information Technology",
] as const;

const TOPICS = [
  "Funding",
  "Entrepreneurship Communities",
  "Late Stage Growth",
  "Start a Business",
  "Marketing and Sales",
  "Close or Exit a Business",
  "International Trade",
  "Relocate a Business to Utah",
  "Taxes and Finance",
  "Other",
] as const;

type Row = {
  id: number;
  title: string;
  description: string | null;
};

type RetagResult = {
  industries: string[];
  topics: string[];
  reasoning?: string;
};

const SYSTEM = `You are an expert classifier for the Utah Governor's Office of Economic Opportunity. You read state-program descriptions and assign accurate Industry and Topic tags.

You return STRICT JSON only — no markdown fences, no prose.
Schema:
{
  "industries": ["..."],   // 0 to 3 industries that the program SPECIFICALLY supports. If a program is industry-agnostic (e.g., a generic loan fund, coworking, or general business advising), return [].
  "topics": ["..."]        // 1 to 4 topics the program addresses
}

Allowed industries (use exact strings, copy-paste):
${INDUSTRIES.map((i) => `- "${i}"`).join("\n")}

Allowed topics (use exact strings, copy-paste):
${TOPICS.map((t) => `- "${t}"`).join("\n")}

Rules:
- Be CONSERVATIVE on industries. If the description doesn't explicitly target an industry, leave the array empty. Do NOT default-tag everything; that defeats the purpose.
- "Aerospace and Defense" only if explicitly aerospace, defense, dual-use tech, or DoD-adjacent.
- "Software and Information Technology" only if the program serves tech/software companies specifically (NOT generic accelerators).
- "Other" should be used sparingly when the program targets a niche industry not in the list (e.g., natural resources, energy).
- Topics: pick 1-4 that genuinely apply.`;

async function classify(row: Row): Promise<RetagResult> {
  const userPrompt = `Title: ${row.title}\n\nDescription: ${row.description ?? "(no description)"}\n\nClassify and return JSON only.`;

  const resp = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 400,
    system: SYSTEM,
    messages: [{ role: "user", content: userPrompt }],
    temperature: 0,
  });

  const text = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  // Extract first JSON object
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`No JSON in response: ${text.slice(0, 100)}`);
  const parsed = JSON.parse(match[0]);
  return {
    industries: Array.isArray(parsed.industries)
      ? parsed.industries.filter((i: unknown) =>
          typeof i === "string" && (INDUSTRIES as readonly string[]).includes(i)
        )
      : [],
    topics: Array.isArray(parsed.topics)
      ? parsed.topics.filter((t: unknown) =>
          typeof t === "string" && (TOPICS as readonly string[]).includes(t)
        )
      : [],
  };
}

async function pLimit<T>(
  items: T[],
  worker: (item: T, index: number) => Promise<void>,
  limit: number
) {
  const queue = [...items.entries()];
  const runners = Array.from({ length: limit }, async () => {
    while (queue.length) {
      const next = queue.shift();
      if (!next) break;
      const [i, item] = next;
      try {
        await worker(item, i);
      } catch (e) {
        console.error(`Item ${i} failed:`, e);
      }
    }
  });
  await Promise.all(runners);
}

async function main() {
  // Only retag rows still tagged with the noisy default (>= 8 industries)
  const { data, error } = await supabase
    .from("resources")
    .select("id, title, description, industries");
  if (error || !data) {
    console.error(error);
    process.exit(1);
  }
  const rows = (data as (Row & { industries: string[] })[]).filter(
    (r) => (r.industries?.length ?? 0) >= 8
  );
  console.log(`Re-tagging ${rows.length} still-noisy resources...`);

  let done = 0;
  // Throttle: ~30 RPM (under 50/min Haiku limit)
  for (const row of rows) {
    try {
      const result = await classify(row);
      const { error: upErr } = await supabase
        .from("resources")
        .update({
          industries: result.industries,
          topics: result.topics,
        })
        .eq("id", row.id);
      if (upErr) {
        console.error(`Update ${row.id} failed:`, upErr.message);
      }
    } catch (e) {
      console.error(`Row ${row.id} failed:`, (e as Error).message);
      // Back off on rate limits
      await new Promise((r) => setTimeout(r, 60_000));
    }
    done++;
    if (done % 10 === 0 || done === rows.length) {
      console.log(`  ${done}/${rows.length}`);
    }
    // 2s delay between requests = 30 RPM
    await new Promise((r) => setTimeout(r, 2000));
  }

  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
