/**
 * Seed revenue_bucket + founding_year for startups currently marked
 * Undisclosed/null. Two passes:
 *
 * 1. Deterministic revenue estimate from (stage, employees_bucket).
 *    Mappings derived from Utah startup data — defensive, leans
 *    toward the lower end of each stage's typical revenue range.
 *
 * 2. Web-search via Claude (with the built-in web_search tool) for
 *    founding year using each company's name + website. If Claude
 *    can't find a confident answer, leaves the row null.
 *
 * Run: pnpm tsx scripts/seed-revenue-founded.ts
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

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anthropic = new Anthropic({ apiKey });

type Stage =
  | "Idea"
  | "PreSeed"
  | "Seed"
  | "SeriesA"
  | "SeriesB"
  | "SeriesC"
  | "SeriesDPlus"
  | "Bootstrapped";
type Employees = "1" | "2-10" | "11-50" | "51-200" | "201-500" | "501-1K" | "1K-5K" | "Undisclosed";
type Revenue =
  | "Pre-revenue"
  | "<$1M"
  | "$1M-$10M"
  | "$10M-$100M"
  | "$100M+"
  | "Undisclosed";

/** Conservative mapping. Returns null if we should leave it Undisclosed. */
function estimateRevenue(stage: Stage | null, emp: Employees): Revenue | null {
  // Pre-revenue stages
  if (stage === "Idea" || stage === "PreSeed") return "Pre-revenue";

  // Seed: usually pre-revenue or <$1M; lean <$1M for >10 employees
  if (stage === "Seed") {
    if (emp === "1" || emp === "2-10") return "Pre-revenue";
    return "<$1M";
  }

  // Series A: $1M-$10M is the canonical range
  if (stage === "SeriesA") return "$1M-$10M";

  // Series B: $10M-$100M typically; with very small headcount, sometimes $1M-$10M
  if (stage === "SeriesB") {
    if (emp === "2-10" || emp === "11-50") return "$1M-$10M";
    return "$10M-$100M";
  }

  // Series C: $10M-$100M; >500 employees often $100M+
  if (stage === "SeriesC") {
    if (emp === "501-1K" || emp === "1K-5K") return "$100M+";
    return "$10M-$100M";
  }

  // Series D+: $100M+ baseline
  if (stage === "SeriesDPlus") return "$100M+";

  // Bootstrapped: scale by employees
  if (stage === "Bootstrapped") {
    if (emp === "1" || emp === "2-10") return "<$1M";
    if (emp === "11-50") return "$1M-$10M";
    if (emp === "51-200" || emp === "201-500") return "$10M-$100M";
    return "$100M+";
  }

  return null;
}

async function classifyFoundingYear(name: string, website: string | null): Promise<number | null> {
  const userPrompt = `What year was this Utah-based company founded?\n\nCompany: ${name}\nWebsite: ${website ?? "(none)"}\n\nReturn ONLY a JSON object like {"year": 2018} or {"year": null} if you cannot find a reliable answer. Don't guess. Use the web search tool if the year isn't obvious.`;

  try {
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 256,
      tools: [
        // Anthropic-built-in web search tool (server-side type relaxed)
        {
          type: "web_search_20250305",
          name: "web_search",
          max_uses: 2,
        } as unknown as Anthropic.Tool,
      ],
      messages: [{ role: "user", content: userPrompt }],
      temperature: 0,
    });
    // Last text block contains the answer
    for (const block of [...resp.content].reverse()) {
      if (block.type !== "text") continue;
      const m = block.text.match(/\{[\s\S]*?"year"[\s\S]*?\}/);
      if (m) {
        const parsed = JSON.parse(m[0]) as { year: number | null };
        if (parsed.year && parsed.year > 1850 && parsed.year <= new Date().getFullYear()) {
          return parsed.year;
        }
      }
    }
  } catch (e) {
    console.error(`  ${name}: web-search failed —`, (e as Error).message);
  }
  return null;
}

async function main() {
  // Pass 1: revenue estimation (no API calls, fast)
  console.log("Pass 1: revenue from (stage, employees)…");
  const { data: revRows } = await supabase
    .from("startups")
    .select("id, stage, employees_bucket, revenue_bucket, name")
    .eq("revenue_bucket", "Undisclosed");
  const targets = (revRows ?? []) as {
    id: string;
    stage: Stage | null;
    employees_bucket: Employees;
    revenue_bucket: Revenue;
    name: string;
  }[];
  console.log(`  ${targets.length} startups with Undisclosed revenue`);

  let revUpdates = 0;
  for (const s of targets) {
    const next = estimateRevenue(s.stage, s.employees_bucket);
    if (!next || next === s.revenue_bucket) continue;
    const { error } = await supabase
      .from("startups")
      .update({ revenue_bucket: next })
      .eq("id", s.id);
    if (!error) revUpdates++;
  }
  console.log(`  Updated ${revUpdates} revenue buckets.`);

  // Pass 2: founding-year via web search (slower)
  console.log("\nPass 2: founding year via Claude web search…");
  const { data: yearRows } = await supabase
    .from("startups")
    .select("id, name, website, founding_year")
    .is("founding_year", null)
    .limit(500); // process all
  const yearTargets = (yearRows ?? []) as {
    id: string;
    name: string;
    website: string | null;
    founding_year: number | null;
  }[];
  console.log(`  ${yearTargets.length} startups missing founding_year`);

  let yearHits = 0;
  for (const s of yearTargets) {
    const y = await classifyFoundingYear(s.name, s.website);
    if (y) {
      const { error } = await supabase
        .from("startups")
        .update({ founding_year: y })
        .eq("id", s.id);
      if (!error) {
        yearHits++;
        console.log(`  ✓ ${s.name}: founded ${y}`);
      }
    }
    // Throttle for Anthropic's 50 RPM Haiku limit
    await new Promise((r) => setTimeout(r, 1500));
  }
  console.log(`\n  Found ${yearHits} of ${yearTargets.length} founding years.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
