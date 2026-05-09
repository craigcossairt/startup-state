/**
 * Geocode every startup via Mapbox.
 *
 * Background: the original ingest used a 67-city centroid lookup with
 * deterministic jitter. Any startup whose city couldn't be parsed out
 * of full_address fell back to UNKNOWN_CITY_COORD (40.0, -111.5) — the
 * same point west of Billies Mountain — producing a visible cluster
 * of ~33 stranded markers on the live map.
 *
 * Fix: geocode every startup's full_address (or name + ", Utah" if no
 * address) against Mapbox v6, store actual lat/lng + the cleaned city.
 * The 67-city lookup remains in the ingest script as a fallback for
 * future rows that fail geocoding.
 *
 * Run: pnpm tsx scripts/geocode-startups.ts
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const MAPBOX_TOKEN =
  process.env.MAPBOX_SECRET_TOKEN?.trim() ||
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Bias geocoding to Utah so e.g. "Provo" doesn't resolve to the river or
// a place in another state.
const UTAH_BBOX = [-114.05, 36.99, -109.04, 42.0] as const; // [W, S, E, N]

type Startup = {
  id: string;
  name: string;
  full_address: string | null;
  city: string | null;
  lat: number;
  lng: number;
};

type MapboxFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    place_formatted?: string;
    context?: {
      place?: { name?: string };
      locality?: { name?: string };
    };
  };
};

async function geocode(query: string): Promise<{
  lat: number;
  lng: number;
  city: string | null;
} | null> {
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", query);
  url.searchParams.set("country", "us");
  url.searchParams.set("limit", "1");
  url.searchParams.set("bbox", UTAH_BBOX.join(","));
  url.searchParams.set("access_token", MAPBOX_TOKEN);

  const resp = await fetch(url.toString());
  if (!resp.ok) {
    throw new Error(`Mapbox ${resp.status}: ${await resp.text()}`);
  }
  const json = (await resp.json()) as { features?: MapboxFeature[] };
  const feat = json.features?.[0];
  if (!feat) return null;
  const [lng, lat] = feat.geometry.coordinates;
  const city =
    feat.properties.context?.place?.name ??
    feat.properties.context?.locality?.name ??
    null;
  return { lat, lng, city };
}

function buildQuery(s: Startup): string {
  // Prefer the full address. If it doesn't contain "Utah" / "UT", append it
  // to bias geocoding even tighter. If no address, fall back to name + Utah.
  const addr = s.full_address?.trim();
  if (addr) {
    if (/\b(ut|utah)\b/i.test(addr)) return addr;
    return `${addr}, Utah`;
  }
  return `${s.name}, Utah`;
}

async function main() {
  const { data, error } = await supabase
    .from("startups")
    .select("id, name, full_address, city, lat, lng");
  if (error) throw error;
  const startups = (data ?? []) as Startup[];
  console.log(`Geocoding ${startups.length} startups…`);

  let ok = 0;
  let skipped = 0;
  let failed = 0;

  for (const s of startups) {
    const query = buildQuery(s);
    try {
      const result = await geocode(query);
      if (!result) {
        skipped += 1;
        console.log(`  ${s.name}: no result for "${query}"`);
        continue;
      }
      const { lat, lng, city } = result;
      // Sanity: stay inside Utah bbox. Shouldn't happen with bbox filter,
      // but defend anyway.
      const inside =
        lng >= UTAH_BBOX[0] &&
        lng <= UTAH_BBOX[2] &&
        lat >= UTAH_BBOX[1] &&
        lat <= UTAH_BBOX[3];
      if (!inside) {
        skipped += 1;
        console.log(`  ${s.name}: result outside Utah, skipping`);
        continue;
      }

      const update: Record<string, unknown> = { lat, lng };
      if (city && (!s.city || /\d/.test(s.city))) {
        // Replace city if missing or if current value looks like an address
        update.city = city;
      }

      const upd = await supabase.from("startups").update(update).eq("id", s.id);
      if (upd.error) {
        failed += 1;
        console.log(`  ${s.name}: db update failed — ${upd.error.message}`);
      } else {
        ok += 1;
        if (ok % 20 === 0) console.log(`  ${ok}/${startups.length} done`);
      }
    } catch (e) {
      failed += 1;
      console.log(`  ${s.name}: ${(e as Error).message}`);
    }
    // Mapbox free tier is 600 req/min. 100ms throttle is well under.
    await new Promise((r) => setTimeout(r, 120));
  }

  console.log(`\n  ✓ ${ok} updated, ${skipped} skipped (no result), ${failed} failed.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
