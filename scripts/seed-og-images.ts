/**
 * Auto-seed og:image URLs for every Startup that has a website.
 *
 * Strategy: fetch the homepage, parse <meta property="og:image">.
 * Owners can override by uploading manual photos via /claim/<id>/edit;
 * the slide-over prefers manual photos and falls back to og_image_url.
 *
 * Run: SUPABASE_SERVICE_ROLE_KEY=xxx pnpm tsx scripts/seed-og-images.ts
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

const TIMEOUT_MS = 10_000;

function withProtocol(s: string): string {
  if (!s) return s;
  return s.startsWith("http") ? s : `https://${s}`;
}

function resolveUrl(base: string, src: string): string {
  if (!src) return src;
  if (src.startsWith("http")) return src;
  if (src.startsWith("//")) return `https:${src}`;
  try {
    return new URL(src, base).toString();
  } catch {
    return src;
  }
}

async function fetchOgImage(website: string): Promise<string | null> {
  const u = withProtocol(website);
  let html: string;
  try {
    const resp = await fetch(u, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; StartupStateBot/1.0; +https://startup-state-opal.vercel.app)",
      },
      redirect: "follow",
    });
    if (!resp.ok) return null;
    html = await resp.text();
  } catch {
    return null;
  }

  // Look for og:image (preferred), twitter:image (fallback), in any quote style.
  const re = /<meta\s+(?:[^>]*?\s)?(?:property|name)\s*=\s*["'](og:image|og:image:url|twitter:image|twitter:image:src)["']\s+(?:[^>]*?\s)?content\s*=\s*["']([^"']+)["']/gi;
  const reAlt = /<meta\s+(?:[^>]*?\s)?content\s*=\s*["']([^"']+)["']\s+(?:[^>]*?\s)?(?:property|name)\s*=\s*["'](og:image|og:image:url|twitter:image|twitter:image:src)["']/gi;

  let candidate: string | null = null;
  for (const match of html.matchAll(re)) {
    candidate = match[2];
    if (match[1].startsWith("og:image")) break; // prefer og:image
  }
  if (!candidate) {
    for (const match of html.matchAll(reAlt)) {
      candidate = match[1];
      if (match[2].startsWith("og:image")) break;
    }
  }

  return candidate ? resolveUrl(u, candidate) : null;
}

async function main() {
  const { data, error } = await supabase
    .from("startups")
    .select("id, name, website, og_image_url")
    .not("website", "is", null);
  if (error) {
    console.error(error);
    process.exit(1);
  }
  const targets = (data ?? []).filter(
    (s) => s.website && (!s.og_image_url || s.og_image_url === "")
  );
  console.log(`Seeding og:image for ${targets.length} startups…`);

  let success = 0;
  let blank = 0;
  for (const s of targets) {
    const ogUrl = await fetchOgImage(s.website!);
    if (ogUrl) {
      const { error: upErr } = await supabase
        .from("startups")
        .update({ og_image_url: ogUrl })
        .eq("id", s.id);
      if (!upErr) success++;
      else console.error(`  ${s.name}: update failed —`, upErr.message);
    } else {
      blank++;
    }
    if ((success + blank) % 10 === 0) {
      console.log(`  ${success + blank}/${targets.length} (${success} hits)`);
    }
  }
  console.log(`\nDone. ${success} populated · ${blank} no og:image found.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
