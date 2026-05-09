"use client";

/**
 * Step page footer: Prev / Next + "back to stage." Forwards persona
 * URL params so navigation preserves personalization.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function StepNavFooter({
  stageSlug,
  stageLabel,
  prevStep,
  nextStep,
}: {
  stageSlug: string;
  stageLabel: string;
  prevStep: { stepId: string; title: string } | null;
  nextStep: { stepId: string; title: string } | null;
}) {
  const sp = useSearchParams();
  const qs = sp.toString() ? `?${sp.toString()}` : "";

  return (
    <section className="bg-background border-t border-border">
      <div className="mx-auto max-w-[860px] px-6 py-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {prevStep ? (
          <Link
            href={`/playbook/${stageSlug}/${prevStep.stepId}${qs}`}
            className="group flex items-center gap-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-background-alt transition-colors p-4"
          >
            <ArrowLeft className="h-4 w-4 text-foreground-muted shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-foreground-muted">
                Previous step
              </p>
              <p className="font-semibold truncate group-hover:text-primary transition-colors">
                {prevStep.title}
              </p>
            </div>
          </Link>
        ) : (
          <Link
            href={`/playbook/${stageSlug}${qs}`}
            className="group flex items-center gap-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-background-alt transition-colors p-4"
          >
            <ArrowLeft className="h-4 w-4 text-foreground-muted shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-foreground-muted">
                Back to
              </p>
              <p className="font-semibold truncate group-hover:text-primary transition-colors">
                {stageLabel}
              </p>
            </div>
          </Link>
        )}

        {nextStep ? (
          <Link
            href={`/playbook/${stageSlug}/${nextStep.stepId}${qs}`}
            className="group flex items-center justify-end gap-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-background-alt transition-colors p-4 sm:text-right"
          >
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-foreground-muted">
                Next step
              </p>
              <p className="font-semibold truncate group-hover:text-primary transition-colors">
                {nextStep.title}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-foreground-muted shrink-0" />
          </Link>
        ) : (
          <Link
            href={`/playbook${qs}`}
            className="group flex items-center justify-end gap-3 rounded-xl border border-border bg-background hover:border-primary/40 hover:bg-background-alt transition-colors p-4 sm:text-right"
          >
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-foreground-muted">
                Back to
              </p>
              <p className="font-semibold truncate group-hover:text-primary transition-colors">
                Playbook home
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-foreground-muted shrink-0" />
          </Link>
        )}
      </div>
    </section>
  );
}
