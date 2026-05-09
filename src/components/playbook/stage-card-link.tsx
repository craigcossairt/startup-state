"use client";

/**
 * Landing stage card. Reads the persona-bar's persona via URL params
 * so the link forwards them along, AND reads localStorage progress so
 * the card can show "X of N steps complete."
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { usePlaybookProgress } from "@/lib/playbook-progress";

export function StageCardLink({
  slug,
  label,
  shortLabel,
  accent,
  stepCount,
}: {
  slug: string;
  label: string;
  shortLabel: string;
  accent: string;
  stepCount: number;
}) {
  const sp = useSearchParams();
  const { completedInStage } = usePlaybookProgress();
  const done = completedInStage(slug);

  // Forward all current URL params (persona + demo) into the stage hub
  const href = sp.toString() ? `/playbook/${slug}?${sp.toString()}` : `/playbook/${slug}`;
  const allDone = stepCount > 0 && done >= stepCount;

  return (
    <Link
      href={href}
      className="group block h-full rounded-2xl border border-border bg-background p-6 hover:border-primary/40 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between mb-4">
        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
          style={{ backgroundColor: `${accent}1f`, color: accent }}
        >
          {shortLabel}
        </span>
        {allDone ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
            <Check className="h-3 w-3" />
            Complete
          </span>
        ) : null}
      </div>
      <h3 className="font-display font-extrabold text-xl tracking-tight leading-tight mb-2">
        {label}
      </h3>
      <p className="text-xs text-foreground-muted">
        {stepCount > 0 ? (
          <>
            {stepCount} step{stepCount === 1 ? "" : "s"}
            {done > 0 ? <span className="text-primary"> · {done} done</span> : null}
          </>
        ) : (
          "Coming soon"
        )}
      </p>
      <span className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:underline">
        Open
        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
