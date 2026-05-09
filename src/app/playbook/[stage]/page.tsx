/**
 * /playbook/<stage> — stage hub
 *
 * Header (stage name + intro) + persona bar + grid of step cards.
 * Each step card links to the per-step page.
 */
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Nav } from "@/components/nav";
import { PersonaBar } from "@/components/playbook/persona-bar";
import { StepCardLink } from "@/components/playbook/step-card-link";
import { fetchStepsForStage, SLUG_TO_STAGE, STAGE_CARDS } from "@/lib/playbook";
import { STAGE_LABEL } from "@/lib/persona";

export const dynamic = "force-dynamic";

const STAGE_INTROS: Record<string, string> = {
  "thinking-of-starting":
    "You're considering a business but haven't committed yet. Validate the spark, learn the rules, talk to people who've done it.",
  starting:
    "Time to turn your idea into a legal entity with first customers. The biggest stage by step count — most founders spend 12–24 months here.",
  growing:
    "Revenue is consistent, you've found product-market fit, and now you need to scale operations and reach new markets.",
  closing:
    "Whether you're winding down or selling, the procedures matter. Do them right and you preserve relationships, capital, and your future flexibility.",
};

export default async function StageHubPage({
  params,
}: {
  params: Promise<{ stage: string }>;
}) {
  const { stage: stageSlug } = await params;
  const stageEnum = SLUG_TO_STAGE[stageSlug];
  if (!stageEnum) notFound();

  const meta = STAGE_CARDS.find((s) => s.slug === stageSlug);
  if (!meta) notFound();

  const steps = await fetchStepsForStage(stageSlug);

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
          <div className="relative mx-auto max-w-[1200px] px-6 py-12 sm:py-16">
            <Link
              href="/playbook"
              className="inline-flex items-center gap-1 text-xs text-foreground-muted hover:text-foreground mb-6"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to all stages
            </Link>
            <p
              className="eyebrow !mb-3"
              style={{ color: meta.accent }}
            >
              {meta.shortLabel} · {steps.length} step{steps.length === 1 ? "" : "s"}
            </p>
            <h1 className="h-display text-4xl sm:text-5xl mb-4">
              {STAGE_LABEL[stageEnum]}
            </h1>
            <p className="text-foreground-muted text-lg leading-relaxed max-w-2xl">
              {STAGE_INTROS[stageSlug] ?? ""}
            </p>
          </div>
        </section>

        {/* STEP GRID */}
        <section className="bg-background">
          <div className="mx-auto max-w-[1200px] px-6 py-12">
            {steps.length === 0 ? (
              <p className="text-sm text-foreground-muted py-8">
                No content yet for this stage. Run the crawl script.
              </p>
            ) : (
              <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {steps.map((step) => (
                  <li key={step.step_id}>
                    <StepCardLink
                      stageSlug={stageSlug}
                      stepId={step.step_id}
                      stepIndex={step.step_index}
                      title={step.title}
                      accent={meta.accent}
                      previewText={step.body_md.split("\n").find((l) => l.trim().length > 0) ?? ""}
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
