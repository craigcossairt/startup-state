/**
 * Bulk-insert resources and startups into Supabase.
 * Reads data/resources.json + data/startups.json (produced by scripts/ingest.py).
 * Uses the SERVICE_ROLE key to bypass RLS for seeding only.
 *
 * Run: pnpm ingest
 */
import { config } from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// Prefer service role if present; fall back to anon key (RLS must be temporarily off).
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or a Supabase key");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const dataDir = path.resolve(process.cwd(), "data");
const resources = JSON.parse(
  fs.readFileSync(path.join(dataDir, "resources.json"), "utf8")
);
const startups = JSON.parse(
  fs.readFileSync(path.join(dataDir, "startups.json"), "utf8")
);

async function main() {
  console.log("Truncating resources and startups...");
  // delete-all via SQL is not available in the JS client; use a wide WHERE
  // clause to delete then re-insert.
  await supabase.from("startups").delete().neq("name", "__never_match__");
  await supabase.from("resources").delete().neq("title", "__never_match__");

  console.log(`Inserting ${resources.length} resources...`);
  const chunkSize = 100;
  for (let i = 0; i < resources.length; i += chunkSize) {
    const batch = resources.slice(i, i + chunkSize);
    const { error } = await supabase.from("resources").insert(batch);
    if (error) {
      console.error(`Resource batch ${i} error:`, error);
      process.exit(1);
    }
    console.log(`  resources ${i + batch.length}/${resources.length}`);
  }

  console.log(`Inserting ${startups.length} startups...`);
  for (let i = 0; i < startups.length; i += chunkSize) {
    const batch = startups.slice(i, i + chunkSize);
    const { error } = await supabase.from("startups").insert(batch);
    if (error) {
      console.error(`Startup batch ${i} error:`, error);
      process.exit(1);
    }
    console.log(`  startups ${i + batch.length}/${startups.length}`);
  }

  // verify
  const { count: rc } = await supabase
    .from("resources")
    .select("*", { count: "exact", head: true });
  const { count: sc } = await supabase
    .from("startups")
    .select("*", { count: "exact", head: true });
  console.log(`\nDone. resources=${rc}, startups=${sc}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
