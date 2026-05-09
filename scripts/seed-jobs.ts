/**
 * Auto-discover open jobs for hiring startups by hitting the public job
 * board APIs of Greenhouse and Lever. Most well-funded Utah startups use
 * one of these two, and both expose unauthenticated read endpoints.
 *
 * Strategy:
 *  1. For each is_hiring startup, derive plausible board slugs from the
 *     company name + domain.
 *  2. Try Greenhouse boards-api first; fallback to Lever.
 *  3. If we hit, set careers_url on the startup and insert top 5 postings
 *     into the existing startup_jobs table (preserving any owner-curated
 *     entries already present).
 *
 * Run: pnpm tsx scripts/seed-jobs.ts
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function slugCandidates(name: string, website: string | null): string[] {
  const cands = new Set<string>();
  const dehyphen = (s: string) => s.replace(/[^a-z0-9]+/g, "");
  const lc = name.toLowerCase();
  cands.add(lc.replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""));
  cands.add(dehyphen(lc));
  if (website) {
    const root = website
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split(".")[0];
    cands.add(root);
    cands.add(dehyphen(root));
  }
  return [...cands].filter(Boolean);
}

type Posting = { title: string; link: string };

async function tryGreenhouse(slug: string): Promise<Posting[] | null> {
  const u = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`;
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(8_000) });
    if (!r.ok) return null;
    const json = (await r.json()) as { jobs?: { title: string; absolute_url: string }[] };
    if (!json.jobs?.length) return null;
    return json.jobs.slice(0, 5).map((j) => ({
      title: j.title,
      link: j.absolute_url,
    }));
  } catch {
    return null;
  }
}

async function tryLever(slug: string): Promise<Posting[] | null> {
  const u = `https://api.lever.co/v0/postings/${slug}?mode=json`;
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(8_000) });
    if (!r.ok) return null;
    const json = (await r.json()) as { text?: string; hostedUrl?: string }[];
    if (!Array.isArray(json) || !json.length) return null;
    return json.slice(0, 5).map((j) => ({
      title: j.text ?? "Open role",
      link: j.hostedUrl ?? "",
    }));
  } catch {
    return null;
  }
}

async function main() {
  const { data, error } = await supabase
    .from("startups")
    .select("id, name, website, careers_url, is_hiring")
    .eq("is_hiring", true);
  if (error) {
    console.error(error);
    process.exit(1);
  }
  const targets = (data ?? []) as {
    id: string;
    name: string;
    website: string | null;
    careers_url: string | null;
    is_hiring: boolean;
  }[];
  console.log(`Looking for jobs at ${targets.length} hiring startups…`);

  let hits = 0;
  for (const s of targets) {
    const cands = slugCandidates(s.name, s.website);
    let jobs: Posting[] | null = null;
    let source: "greenhouse" | "lever" | null = null;
    let careers: string | null = null;

    for (const slug of cands) {
      jobs = await tryGreenhouse(slug);
      if (jobs?.length) {
        source = "greenhouse";
        careers = `https://boards.greenhouse.io/${slug}`;
        break;
      }
      jobs = await tryLever(slug);
      if (jobs?.length) {
        source = "lever";
        careers = `https://jobs.lever.co/${slug}`;
        break;
      }
    }

    if (!jobs?.length || !source) continue;

    // Update careers_url if not already set
    if (!s.careers_url) {
      await supabase.from("startups").update({ careers_url: careers }).eq("id", s.id);
    }

    // Only insert jobs that don't already exist for this startup
    const { data: existing } = await supabase
      .from("startup_jobs")
      .select("title")
      .eq("startup_id", s.id);
    const existingTitles = new Set((existing ?? []).map((j) => j.title));
    const toInsert = jobs
      .filter((j) => !existingTitles.has(j.title))
      .map((j) => ({ startup_id: s.id, title: j.title, link: j.link || null }));

    if (toInsert.length > 0) {
      const { error: insErr } = await supabase.from("startup_jobs").insert(toInsert);
      if (insErr) {
        console.error(`  ${s.name}: insert failed —`, insErr.message);
        continue;
      }
    }

    hits++;
    console.log(`  ✓ ${s.name} (${source}): ${jobs.length} roles`);

    // Throttle slightly to be polite to the public APIs
    await new Promise((r) => setTimeout(r, 250));
  }

  console.log(`\nDone. Found jobs at ${hits} of ${targets.length} hiring startups.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
