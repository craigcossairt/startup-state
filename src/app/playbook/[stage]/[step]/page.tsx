/**
 * /playbook/<stage>/<step> — the step page.
 *
 * MVP layout (M3): renders canonical content + matched programs +
 * curated further-reading. The AI-synthesized "this step, for you"
 * block + cited programs row + "your week" callout land in M4 inside
 * <StepSynthesisPanel> (currently a placeholder section).
 */
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { Nav } from "@/components/nav";
import { PersonaBar } from "@/components/playbook/persona-bar";
import { StepCompleteToggle } from "@/components/playbook/step-complete-toggle";
import { StepNavFooter } from "@/components/playbook/step-nav-footer";
import {
  fetchStep,
  fetchStepsForStage,
  SLUG_TO_STAGE,
  STAGE_CARDS,
  type CanonicalLink,
} from "@/lib/playbook";
import { STAGE_LABEL } from "@/lib/persona";
import { renderMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  program: "Program",
  form: "Form",
  "external-resource": "External resource",
  "further-reading": "Further reading",
};

export default async function StepPage({
  params,
}: {
  params: Promise<{ stage: string; step: string }>;
}) {
  const { stage: stageSlug, step: stepId } = await params;
  const stageEnum = SLUG_TO_STAGE[stageSlug];
  if (!stageEnum) notFound();
  const meta = STAGE_CARDS.find((s) => s.slug === stageSlug);
  if (!meta) notFound();

  const [step, allStepsInStage] = await Promise.all([
    fetchStep(stageSlug, stepId),
    fetchStepsForStage(stageSlug),
  ]);
  if (!step) notFound();

  const stepIdx = allStepsInStage.findIndex((s) => s.step_id === stepId);
  const prevStep = stepIdx > 0 ? allStepsInStage[stepIdx - 1] : null;
  const nextStep =
    stepIdx >= 0 && stepIdx < allStepsInStage.length - 1
      ? allStepsInStage[stepIdx + 1]
      : null;

  const groupedLinks = groupLinks(step.links);
  const bodyHtml = renderMarkdown(step.body_md);

  return (
    <>
      <Nav />
      <Suspense fallback={null}>
        <PersonaBar />
      </Suspense>

      <main className="flex flex-1 flex-col">
        {/* HEADER */}
        <section
          className="relative isolate overflow-hidden border-b border-border"
          style={{ backgroundColor: `${meta.accent}10` }}
        >
          <div className="relative mx-auto max-w-[860px] px-6 py-12 sm:py-16">
            <div className="flex items-center gap-2 text-xs text-foreground-muted mb-5">
              <Link href="/playbook" className="hover:text-foreground">
                Playbook
              </Link>
              <span>›</span>
              <Link
                href={`/playbook/${stageSlug}`}
                className="hover:text-foreground"
              >
                {STAGE_LABEL[stageEnum]}
              </Link>
            </div>

            <div className="flex items-baseline justify-between gap-4 mb-3 flex-wrap">
              <p
                className="eyebrow !mb-0"
                style={{ color: meta.accent }}
              >
                Step {step.step_index.toString().padStart(2, "0")} of{" "}
                {allStepsInStage.length}
              </p>
              <Suspense fallback={null}>
                <StepCompleteToggle stageSlug={stageSlug} stepId={step.step_id} />
              </Suspense>
            </div>

            <h1 className="h-display text-4xl sm:text-5xl mb-4 leading-tight">
              {step.title}
            </h1>
          </div>
        </section>

        {/* AI SYNTHESIS PLACEHOLDER (M4 lands here) */}
        <section className="bg-background border-b border-border">
          <div className="mx-auto max-w-[860px] px-6 py-10">
            <div className="rounded-xl border border-dashed border-border bg-background-alt/50 p-5 text-sm text-foreground-muted">
              <p className="eyebrow !mb-1.5 !text-[0.6rem]">Personalized for you</p>
              <p>
                Set your persona above to see this step rewritten for your
                business — sector, region, community, goals, all of it. AI
                synthesis ships in the next milestone.
              </p>
            </div>
          </div>
        </section>

        {/* CANONICAL BODY */}
        <section className="bg-background">
          <div className="mx-auto max-w-[860px] px-6 py-10">
            <div
              className="prose prose-sm sm:prose-base max-w-none playbook-prose"
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          </div>
        </section>

        {/* CURATED LINKS */}
        {step.links.length > 0 ? (
          <section className="bg-background-alt border-y border-border">
            <div className="mx-auto max-w-[860px] px-6 py-10">
              <h2 className="font-display font-extrabold text-2xl tracking-tight mb-5">
                Resources for this step
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(["program", "form", "external-resource", "further-reading"] as const)
                  .filter((role) => (groupedLinks.get(role) ?? []).length > 0)
                  .map((role) => (
                    <div key={role} className="space-y-2">
                      <p className="eyebrow !mb-2 !text-[0.6rem]">
                        {ROLE_LABEL[role] ?? role}
                      </p>
                      <ul className="space-y-1.5">
                        {(groupedLinks.get(role) ?? []).map((link) => (
                          <li key={link.url}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-start gap-1.5 text-sm hover:text-primary transition-colors"
                            >
                              <span className="underline underline-offset-2 decoration-foreground-muted/40 group-hover:decoration-primary">
                                {link.label}
                              </span>
                              <ExternalLink className="h-3 w-3 text-foreground-muted shrink-0 mt-0.5" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* PREV / NEXT */}
        <Suspense fallback={null}>
          <StepNavFooter
            stageSlug={stageSlug}
            stageLabel={STAGE_LABEL[stageEnum]}
            prevStep={prevStep ? { stepId: prevStep.step_id, title: prevStep.title } : null}
            nextStep={nextStep ? { stepId: nextStep.step_id, title: nextStep.title } : null}
          />
        </Suspense>
      </main>
    </>
  );
}

function groupLinks(links: CanonicalLink[]): Map<string, CanonicalLink[]> {
  const out = new Map<string, CanonicalLink[]>();
  for (const link of links) {
    const role = link.role || "further-reading";
    if (!out.has(role)) out.set(role, []);
    out.get(role)!.push(link);
  }
  return out;
}
