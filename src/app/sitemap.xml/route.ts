/**
 * /sitemap.xml — generated dynamically from journey_step_canonical
 * (so new content shows up automatically).
 *
 * Includes the 19 step pages individually (deep-linkable, indexable
 * by Google + AI agents) plus the static product pages.
 */
import { NextResponse } from "next/server";
import { fetchAllCanonicalSteps } from "@/lib/playbook";

const BASE = "https://startup-state-opal.vercel.app";

type Url = { loc: string; changefreq?: string; priority?: number };

const STATIC_URLS: Url[] = [
  { loc: "/",         changefreq: "weekly",  priority: 1.0 },
  { loc: "/playbook", changefreq: "weekly",  priority: 0.9 },
  { loc: "/startups", changefreq: "daily",   priority: 0.9 },
  { loc: "/careers",  changefreq: "daily",   priority: 0.8 },
  { loc: "/news",     changefreq: "weekly",  priority: 0.7 },
  { loc: "/swag",     changefreq: "monthly", priority: 0.4 },
];

function xmlEscape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function GET() {
  const steps = await fetchAllCanonicalSteps();
  const stageSlugs = new Set(steps.map((s) => s.stage));

  const urls: Url[] = [
    ...STATIC_URLS,
    ...Array.from(stageSlugs).map<Url>((slug) => ({
      loc: `/playbook/${slug}`,
      changefreq: "weekly",
      priority: 0.85,
    })),
    ...steps.map<Url>((s) => ({
      loc: `/playbook/${s.stage}/${s.step_id}`,
      changefreq: "weekly",
      priority: 0.8,
    })),
  ];

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${xmlEscape(BASE + u.loc)}</loc>\n` +
          (u.changefreq ? `    <changefreq>${u.changefreq}</changefreq>\n` : "") +
          (u.priority ? `    <priority>${u.priority.toFixed(1)}</priority>\n` : "") +
          `  </url>`
      )
      .join("\n") +
    `\n</urlset>\n`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
