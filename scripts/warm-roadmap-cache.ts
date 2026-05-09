/**
 * Warm the personalized-roadmap cache for the 6 demo personas
 * so live-demo paths hit cache instantly.
 *
 * Run: pnpm tsx scripts/warm-roadmap-cache.ts
 */
import { config } from "dotenv";
import { DEMO_PERSONAS } from "../src/lib/persona";

config({ path: ".env.local" });

const BASE_URL =
  process.env.PLAYBOOK_BASE_URL?.trim() ||
  "https://startup-state-opal.vercel.app";

async function main() {
  console.log(`Warming roadmaps against ${BASE_URL}\n`);
  for (const dp of DEMO_PERSONAS) {
    const start = Date.now();
    try {
      const r = await fetch(`${BASE_URL}/api/playbook/roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: dp.persona }),
      });
      const j = (await r.json()) as { fromCache?: boolean; plan?: unknown[] };
      const ms = Date.now() - start;
      console.log(
        `  ${dp.name.padEnd(10)} - ${j.plan?.length ?? 0} weeks - ${
          j.fromCache ? "CACHED" : "FRESH"
        } - ${ms}ms`
      );
    } catch (e) {
      console.log(`  ${dp.name}: failed - ${(e as Error).message}`);
    }
    // Throttle so we stay clear of any rate limits
    await new Promise((r) => setTimeout(r, 1500));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
