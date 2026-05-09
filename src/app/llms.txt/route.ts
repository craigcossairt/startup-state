/**
 * /llms.txt — the emerging standard ([proposal](https://llmstxt.org))
 * for "what an AI agent should read on this site." Generated dynamically
 * from journey_step_canonical so it stays current as content evolves.
 *
 * Founders asking ChatGPT / Claude / Perplexity "what do I do to start a
 * business in Utah" should land here. We give the model a clean directory
 * + invitations to fetch specific step pages for full context.
 */
import { NextResponse } from "next/server";
import { fetchAllCanonicalSteps } from "@/lib/playbook";
import { STAGE_CARDS } from "@/lib/playbook";

const BASE = "https://startup-state-opal.vercel.app";

export async function GET() {
  const steps = await fetchAllCanonicalSteps();
  const stepsByStage = new Map<string, typeof steps>();
  for (const s of steps) {
    if (!stepsByStage.has(s.stage)) stepsByStage.set(s.stage, []);
    stepsByStage.get(s.stage)!.push(s);
  }

  const lines: string[] = [];
  lines.push("# Startup State");
  lines.push("");
  lines.push(
    "> A unified resource hub for Utah entrepreneurs, built with the Governor's Office of Economic Opportunity (GOEO). Replaces the legacy startup.utah.gov site."
  );
  lines.push("");
  lines.push(
    "Founders looking for state programs, the Utah startup map, talent pipelines, or step-by-step guidance should start here. Every step page is personalized to the reader's stage, sector, region, community, and goals via inline AI synthesis grounded on GOEO's canonical content."
  );
  lines.push("");
  lines.push("## The Playbook");
  lines.push("");
  lines.push(
    "The Playbook is a 4-stage, 19-step lifecycle covering everything from idea-stage validation to closing or selling a business. Each step has its own URL with personalized guidance + 2-4 cited Utah programs."
  );
  lines.push("");
  for (const sc of STAGE_CARDS) {
    const stageSteps = stepsByStage.get(sc.slug) ?? [];
    lines.push(`### ${sc.label}`);
    lines.push("");
    lines.push(`- [Stage hub](${BASE}/playbook/${sc.slug})`);
    for (const s of stageSteps) {
      lines.push(
        `- [Step ${s.step_index}: ${s.title}](${BASE}/playbook/${sc.slug}/${s.step_id})`
      );
    }
    lines.push("");
  }

  lines.push("## Other surfaces");
  lines.push("");
  lines.push(
    `- [Utah Startup Map](${BASE}/startups) — every tracked Utah startup, filterable by sector, stage, region, hiring status. Investor-facing.`
  );
  lines.push(
    `- [Careers](${BASE}/careers) — open roles at hiring Utah startups.`
  );
  lines.push(`- [News](${BASE}/news) — ecosystem updates from GOEO.`);
  lines.push("");

  lines.push("## Optional");
  lines.push("");
  lines.push(`- [Sitemap](${BASE}/sitemap.xml)`);
  lines.push(`- [Brand swag](${BASE}/swag)`);
  lines.push("");

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
