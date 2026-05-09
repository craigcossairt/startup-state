/**
 * One-shot crawl of the 19 startup.utah.gov entrepreneur-journey step
 * pages. Workflow:
 *
 *   raw HTML → cheerio extracts <main> + strips noise → Claude Haiku
 *   normalizes to clean markdown + structured links + key claims →
 *   upsert into public.journey_step_canonical.
 *
 * Per ADR-0002: this is a content migration, not a sync. We own the
 * content after it lands; GOED staff edit it via admin / Supabase Studio.
 *
 * robots.txt declares Crawl-delay: 10 — we honor that.
 *
 * Run: unset ANTHROPIC_API_KEY ANTHROPIC_BASE_URL && \
 *      node --env-file=.env.local --import tsx scripts/crawl-journey-pages.ts
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";
import * as cheerio from "cheerio";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY!;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anthropic = new Anthropic({ apiKey: ANTHROPIC_KEY });

const USER_AGENT =
  "StartupStateBot/1.0 (+https://startup-state-opal.vercel.app)";
const CRAWL_DELAY_MS = 10_000; // honor robots.txt

type StepDef = {
  id: string;
  stage: "thinking-of-starting" | "starting" | "growing" | "closing";
  step_index: number;
  title: string;
  url: string;
};

const STEPS: StepDef[] = [
  // Thinking of starting
  { id: "find-idea",            stage: "thinking-of-starting", step_index: 1, title: "Find your big idea",                       url: "https://startup.utah.gov/find-idea/" },
  { id: "business-skills",      stage: "thinking-of-starting", step_index: 2, title: "Important business skills",                url: "https://startup.utah.gov/business-skills/" },
  // Starting my business
  { id: "business-validation",  stage: "starting", step_index: 1, title: "Business validation",                                  url: "https://startup.utah.gov/business-validation/" },
  { id: "build-product",        stage: "starting", step_index: 2, title: "Build your product or service",                        url: "https://startup.utah.gov/build-product/" },
  { id: "develop-brand",        stage: "starting", step_index: 3, title: "Develop your brand and marketing strategy",            url: "https://startup.utah.gov/develop-brand/" },
  { id: "business-plan-step",   stage: "starting", step_index: 4, title: "Write your business plan",                             url: "https://startup.utah.gov/business-plan-step/" },
  { id: "registration",         stage: "starting", step_index: 5, title: "Registration and licensure",                           url: "https://startup.utah.gov/registration/" },
  { id: "business-operations",  stage: "starting", step_index: 6, title: "Establish business operations",                        url: "https://startup.utah.gov/business-operations/" },
  { id: "fund-small-business",  stage: "starting", step_index: 7, title: "Obtain funding",                                       url: "https://startup.utah.gov/fund-small-business/" },
  { id: "find-space",           stage: "starting", step_index: 8, title: "Find office space",                                    url: "https://startup.utah.gov/find-space/" },
  { id: "pay-taxes",            stage: "starting", step_index: 9, title: "Pay your taxes",                                       url: "https://startup.utah.gov/pay-taxes/" },
  // Growing my business
  { id: "join-community",        stage: "growing", step_index: 1, title: "Join a community",                                     url: "https://startup.utah.gov/join-community/" },
  { id: "growth-funding",        stage: "growing", step_index: 2, title: "Growth-stage funding",                                 url: "https://startup.utah.gov/growth-funding/" },
  { id: "strategic-planning",    stage: "growing", step_index: 3, title: "Strategic planning for growth",                        url: "https://startup.utah.gov/strategic-planning/" },
  { id: "workforce",             stage: "growing", step_index: 4, title: "Workforce and talent acquisition",                     url: "https://startup.utah.gov/workforce/" },
  { id: "government-contracts-2", stage: "growing", step_index: 5, title: "Obtain government contracts",                          url: "https://startup.utah.gov/government-contracts-2/" },
  { id: "international-trade-2", stage: "growing", step_index: 6, title: "International trade",                                  url: "https://startup.utah.gov/international-trade-2/" },
  { id: "relocate-business",     stage: "growing", step_index: 7, title: "Relocate your business to Utah",                       url: "https://startup.utah.gov/relocate-business/" },
  // Closing or selling
  { id: "close-business",        stage: "closing", step_index: 1, title: "Close your business",                                  url: "https://startup.utah.gov/close-business/" },
];

async function fetchPage(url: string): Promise<string> {
  const resp = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!resp.ok) throw new Error(`${url}: HTTP ${resp.status}`);
  return resp.text();
}

/** Extract the meaningful body content from raw HTML using cheerio. */
function extractContent(html: string): { mainHtml: string; links: { url: string; label: string }[] } {
  const $ = cheerio.load(html);

  // Strip non-content
  $("script, style, nav, header, footer, .menu, .sidebar, .site-footer, .site-header, .wp-block-navigation, form, iframe, noscript, .breadcrumbs").remove();

  // Try common WordPress + custom containers in priority order
  const candidates = [
    "main .entry-content",
    "main article",
    "main",
    ".entry-content",
    "article",
    "#content",
    "body",
  ];
  let main: ReturnType<typeof $> | null = null;
  for (const sel of candidates) {
    const el = $(sel).first();
    if (el.length > 0 && el.text().trim().length > 200) {
      main = el;
      break;
    }
  }
  if (!main) main = $("body");

  // Pull out links before stripping HTML so we can hand them to Claude
  // separately. Skip startup.utah.gov links — we ARE the replacement
  // for that site, so we don't surface them as "further reading"
  // (they'd defeat the entire migration).
  const linkSet = new Map<string, string>();
  main.find("a[href]").each((_, el) => {
    const $el = $(el);
    const href = ($el.attr("href") ?? "").trim();
    const label = $el.text().trim().replace(/\s+/g, " ");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    if (/(?:^|\/\/)([\w-]+\.)?startup\.utah\.gov/i.test(href)) return;
    if (!linkSet.has(href)) linkSet.set(href, label || href);
  });

  // Trim whitespace
  const mainHtml = main.html()?.replace(/\s+/g, " ").trim() ?? "";
  const links = Array.from(linkSet, ([url, label]) => ({ url, label }));
  return { mainHtml, links };
}

const NORMALIZE_PROMPT = `You are normalizing a single page from startup.utah.gov for a content migration.

Input: a chunk of HTML from the page's main content area, plus a list of all outbound links found in that content.

Output: a SINGLE JSON object (no prose, no markdown fences) with these exact keys:
{
  "body_md": string,         // clean markdown body of the page. Preserve every factual claim, every figure, every program name, every Utah-specific detail. Use ## for sub-section headings. NO TOC. NO BREADCRUMBS. Around 250-600 words.
  "links": [                 // structured list of the outbound links the user might find useful
    {
      "url": string,
      "label": string,
      "role": "program" | "form" | "external-resource" | "further-reading"
        // program     = a named GOEO/government/Utah-specific program or service
        // form        = a registration form or government filing
        // external-resource = third-party service (LegalZoom, BambooHR, Slack, etc.)
        // further-reading = an article or blog post
    }
  ],
  "key_claims": [string]     // 3-5 short factual claims a writer could ground new content on. Each <120 chars.
}

Rules:
- Preserve every URL exactly as given.
- Drop boilerplate ("subscribe to our newsletter", "share this post", repeated CTAs).
- Drop links to navigation, breadcrumbs, or sibling pages on startup.utah.gov.
- If a link role is unclear, default to "further-reading".
- Output ONLY the JSON. No explanations.`;

type Normalized = {
  body_md: string;
  links: { url: string; label: string; role: string }[];
  key_claims: string[];
};

async function normalizeWithClaude(
  step: StepDef,
  mainHtml: string,
  links: { url: string; label: string }[]
): Promise<Normalized> {
  // Cap input size to keep token costs sensible
  const trimmedHtml = mainHtml.length > 40_000 ? mainHtml.slice(0, 40_000) : mainHtml;
  const userMsg = `Step: ${step.title}
Source: ${step.url}

HTML:
${trimmedHtml}

Outbound links found in content:
${links.map((l) => `- ${l.url}  ${l.label}`).join("\n")}`;

  const resp = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 3000,
    temperature: 0,
    system: NORMALIZE_PROMPT,
    messages: [{ role: "user", content: userMsg }],
  });

  for (const block of resp.content) {
    if (block.type !== "text") continue;
    // Try to extract JSON object from the response
    const m = block.text.match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      return JSON.parse(m[0]) as Normalized;
    } catch (e) {
      throw new Error(`JSON parse failed for ${step.id}: ${(e as Error).message}`);
    }
  }
  throw new Error(`No text block in Claude response for ${step.id}`);
}

async function main() {
  console.log(`Crawling ${STEPS.length} startup.utah.gov journey pages…`);
  console.log(`(Crawl-delay: ${CRAWL_DELAY_MS / 1000}s per robots.txt)\n`);

  let ok = 0;
  let failed = 0;

  for (const step of STEPS) {
    const start = Date.now();
    try {
      console.log(`→ ${step.id}`);
      const html = await fetchPage(step.url);
      const { mainHtml, links } = extractContent(html);
      if (mainHtml.length < 200) {
        console.log(`  ! mainHtml too short (${mainHtml.length}); skipping.`);
        failed += 1;
        continue;
      }
      const normalized = await normalizeWithClaude(step, mainHtml, links);

      const upd = await supabase.from("journey_step_canonical").upsert({
        step_id: step.id,
        stage: step.stage,
        step_index: step.step_index,
        title: step.title,
        source_url: step.url,
        body_md: normalized.body_md,
        links: normalized.links,
        key_claims: normalized.key_claims,
        ingested_at: new Date().toISOString(),
      });

      if (upd.error) throw new Error(upd.error.message);

      console.log(
        `  ✓ ${normalized.body_md.length} chars body · ${normalized.links.length} links · ${normalized.key_claims.length} claims`
      );
      ok += 1;
    } catch (e) {
      console.log(`  ✗ ${step.id}: ${(e as Error).message}`);
      failed += 1;
    }

    // Honor crawl-delay between requests (skip after last)
    const elapsed = Date.now() - start;
    if (step !== STEPS[STEPS.length - 1]) {
      const wait = Math.max(0, CRAWL_DELAY_MS - elapsed);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
  }

  console.log(`\n✓ ${ok} ingested, ${failed} failed.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
