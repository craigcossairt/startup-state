/**
 * /robots.txt — explicitly allows AI crawlers (GPTBot, ClaudeBot,
 * PerplexityBot, etc.) so this site shows up when founders ask
 * generative search engines about Utah startup resources.
 *
 * Per the Round 10 directive: this is a Utah-founder resource that
 * should be discoverable by both classical search and generative
 * engines (GEO).
 */
import { NextResponse } from "next/server";

const SITEMAP_URL = "https://startup-state-opal.vercel.app/sitemap.xml";

const ROBOTS = `# Startup State — Utah's entrepreneur resource hub
# Built for the GOED AI Builder Day bounty.

# Generic crawlers
User-agent: *
Allow: /
Disallow: /admin
Disallow: /claim
Disallow: /auth
Disallow: /api

# Generative AI / LLM agents — explicitly allowed
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: CCBot
Allow: /

User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITEMAP_URL}
`;

export function GET() {
  return new NextResponse(ROBOTS, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
