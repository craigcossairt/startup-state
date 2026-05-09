"use client";

/**
 * Step-page panel: 3-4 GOEO programs that match the reader's persona
 * AND are topically relevant to this specific step.
 *
 * Deterministic — no Claude call. Uses the existing matchResources()
 * scorer (same algorithm that powers /navigator's resource list, now
 * surfaced inline at the right step) plus a step→topic filter from
 * src/lib/step-topics.ts.
 *
 * Re-scores client-side on persona change so editing the persona bar
 * updates the panel without a round-trip.
 */
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { paramsToPersona, EMPTY_PERSONA } from "@/lib/persona";
import {
  matchResources,
  type Resource,
  type ScoredResource,
} from "@/lib/matching";
import { topicsForStep } from "@/lib/step-topics";

const MAX_PROGRAMS = 4;

export function StepMatchedPrograms({ stepId }: { stepId: string }) {
  const sp = useSearchParams();
  const hasPersona = sp.has("stage");
  const persona = hasPersona ? paramsToPersona(sp) : EMPTY_PERSONA;

  const [resources, setResources] = React.useState<Resource[] | null>(null);

  // Lazy-fetch resources once per session (the resource list is small
  // and static; same hint pattern global-ask-panel uses)
  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/resources")
      .then((r) => r.json())
      .then((j: { resources?: Resource[] }) => {
        if (!cancelled) setResources(j.resources ?? []);
      })
      .catch(() => {
        if (!cancelled) setResources([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stepTopics = React.useMemo(() => topicsForStep(stepId), [stepId]);

  // Re-score for THIS step: step-topic focus dominates, persona match
  // is the tiebreaker, "topic noise" (programs tagged with many topics
  // are usually general purpose and less focused on any one step) is
  // a small penalty.
  //
  // Round 12 fix: previously this just took the top of matchResources()
  // filtered to step-topic overlap. That returned UVU Entrepreneur
  // Institute on the Obtain-Funding step because UVU has Funding among
  // 4 topics. New scoring promotes step-focused programs first.
  const matches: ScoredResource[] = React.useMemo(() => {
    if (!resources) return [];
    const personaScored = matchResources(persona, resources);
    const candidates = personaScored.filter((s) =>
      (s.resource.topics ?? []).some((t) => stepTopics.includes(t))
    );
    const fallback = candidates.length > 0 ? candidates : personaScored;
    const stepRescored = fallback.map((s) => {
      const topicCount = (s.resource.topics ?? []).length;
      const stepHits = (s.resource.topics ?? []).filter((t) =>
        stepTopics.includes(t)
      ).length;
      const focus = stepHits / Math.max(1, topicCount); // 0..1
      const noisePenalty = Math.max(0, topicCount - 3) * 0.4;
      const stepScore = stepHits * 5 + focus * 4 + s.score * 0.5 - noisePenalty;
      return { ...s, score: stepScore };
    });
    stepRescored.sort((a, b) => b.score - a.score);
    return stepRescored.slice(0, MAX_PROGRAMS);
  }, [resources, persona, stepTopics]);

  if (resources === null) {
    return (
      <section className="bg-background border-b border-border">
        <div className="mx-auto max-w-[860px] px-6 py-10">
          <div className="rounded-xl border border-border bg-background-alt/50 p-5">
            <div className="h-3 w-1/3 rounded bg-foreground-muted/15 animate-pulse mb-4" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-lg bg-foreground-muted/10 animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (matches.length === 0) return null;

  return (
    <section className="bg-background border-b border-border">
      <div className="mx-auto max-w-[860px] px-6 py-10">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="eyebrow !mb-0 !text-primary">
            {hasPersona
              ? "Programs matched to you for this step"
              : "Programs for this step"}
          </p>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {matches.map((m) => (
            <li key={m.resource.id}>
              <a
                href={m.resource.link ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full rounded-lg border border-border bg-background hover:border-primary/40 hover:shadow-sm transition-all p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <h3 className="font-display font-extrabold text-base leading-tight tracking-tight">
                    {m.resource.title}
                  </h3>
                  <ArrowUpRight className="h-3.5 w-3.5 text-foreground-muted group-hover:text-primary transition-colors shrink-0 mt-0.5" />
                </div>
                {m.resource.description ? (
                  <p className="text-xs text-foreground-muted leading-snug line-clamp-2 mb-2">
                    {m.resource.description}
                  </p>
                ) : null}
                {m.reasons.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {m.reasons.slice(0, 3).map((r, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-bright-green/15 text-primary"
                      >
                        {r.label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
        {!hasPersona ? (
          <p className="mt-4 text-xs text-foreground-muted">
            Set your persona in the bar above to see programs matched to your
            sector, community, and goal.
          </p>
        ) : null}
      </div>
    </section>
  );
}
