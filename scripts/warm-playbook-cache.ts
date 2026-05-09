/**
 * Warm the Playbook synthesis cache.
 *
 * Hits /api/playbook/synthesize for every (step, persona) combo we
 * want to be instant for visitors:
 *
 *   - 19 general (no-persona) entries — what anonymous visitors see
 *   - 19 × 6 demo personas (Jordan, Maria, Marcus, Priya, David, Amir)
 *   = 133 cache rows total
 *
 * Each call is roughly $0.005 of Claude Haiku; total ~$0.65.
 *
 * Throttled to ~6 req/min to stay well below Anthropic's 50 RPM limit
 * and to avoid hammering Vercel cold-starts.
 *
 * Run: pnpm tsx scripts/warm-playbook-cache.ts
 *
 * Env: PLAYBOOK_BASE_URL defaults to the prod alias. Set to
 *      http://localhost:3000 to warm a local dev cache.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { DEMO_PERSONAS } from "../src/lib/persona";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const BASE_URL =
  process.env.PLAYBOOK_BASE_URL?.trim() ||
  "https://startup-state-opal.vercel.app";

const supabase = createClient(SUPABASE_URL, ANON, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Each Claude call takes ~5-15s on its own; this adds a small buffer
// to keep us well under Anthropic's 50 RPM Haiku limit + Vercel's
// concurrent-function ceiling.
const THROTTLE_MS = 2_500;

type StepRow = { step_id: string; title: string; stage: string };

async function fetchSteps(): Promise<StepRow[]> {
  const { data, error } = await supabase
    .from("journey_step_canonical")
    .select("step_id, title, stage")
    .order("stage")
    .order("step_index");
  if (error) throw error;
  return (data ?? []) as StepRow[];
}

type Job = { stepId: string; stepTitle: string; persona: typeof DEMO_PERSONAS[0]["persona"] | null; label: string };

async function warmOne(job: Job): Promise<{ ok: boolean; status: number; bytes: number; error?: string }> {
  // Read the entire SSE stream so the server has time to write to cache
  // before we move on.
  const resp = await fetch(`${BASE_URL}/api/playbook/synthesize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ step_id: job.stepId, persona: job.persona }),
  });
  if (!resp.ok || !resp.body) {
    return { ok: false, status: resp.status, bytes: 0, error: await resp.text() };
  }
  const reader = resp.body.getReader();
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value?.byteLength ?? 0;
  }
  return { ok: true, status: 200, bytes };
}

async function main() {
  console.log(`Warming Playbook cache against: ${BASE_URL}`);

  const steps = await fetchSteps();
  console.log(`  ${steps.length} canonical steps`);

  const jobs: Job[] = [];
  // 1. 19 general (no-persona) entries
  for (const s of steps) {
    jobs.push({ stepId: s.step_id, stepTitle: s.title, persona: null, label: "general" });
  }
  // 2. 19 × 6 demo personas
  for (const dp of DEMO_PERSONAS) {
    for (const s of steps) {
      jobs.push({ stepId: s.step_id, stepTitle: s.title, persona: dp.persona, label: dp.name });
    }
  }
  console.log(`  ${jobs.length} cache rows to warm`);
  console.log(`  ~${Math.round((jobs.length * THROTTLE_MS) / 60_000)} min total\n`);

  let ok = 0;
  let failed = 0;
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const start = Date.now();
    try {
      const r = await warmOne(job);
      if (r.ok) {
        ok += 1;
        const tag = `[${i + 1}/${jobs.length}]`;
        console.log(`  ${tag} ✓ ${job.label} × ${job.stepId} — ${r.bytes} bytes`);
      } else {
        failed += 1;
        console.log(
          `  [${i + 1}/${jobs.length}] ✗ ${job.label} × ${job.stepId} — HTTP ${r.status} ${r.error?.slice(0, 100)}`
        );
      }
    } catch (e) {
      failed += 1;
      console.log(`  [${i + 1}/${jobs.length}] ✗ ${job.label} × ${job.stepId} — ${(e as Error).message}`);
    }

    // Throttle (skip after last)
    if (i < jobs.length - 1) {
      const elapsed = Date.now() - start;
      const wait = Math.max(0, THROTTLE_MS - elapsed);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
  }

  // Final inventory
  const inv = await supabase
    .from("playbook_synthesis")
    .select("*", { count: "exact", head: true });
  console.log(`\n✓ ${ok} warmed, ${failed} failed.`);
  console.log(`  Cache now contains ${inv.count ?? 0} rows.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
