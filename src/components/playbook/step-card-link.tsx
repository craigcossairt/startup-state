"use client";

/**
 * Step card on a stage hub. Forwards URL params (persona) into the
 * step page, and shows the localStorage "done" badge when the visitor
 * has marked it complete.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { usePlaybookProgress } from "@/lib/playbook-progress";

export function StepCardLink({
  stageSlug,
  stepId,
  stepIndex,
  title,
  accent,
  previewText,
}: {
  stageSlug: string;
  stepId: string;
  stepIndex: number;
  title: string;
  accent: string;
  previewText: string;
}) {
  const sp = useSearchParams();
  const { isDone } = usePlaybookProgress();
  const done = isDone(stageSlug, stepId);

  const href = sp.toString()
    ? `/playbook/${stageSlug}/${stepId}?${sp.toString()}`
    : `/playbook/${stageSlug}/${stepId}`;

  // Extract a short preview from the canonical body (cap to ~110 chars,
  // strip markdown headers / bullets so the card reads cleanly)
  const preview =
    previewText
      .replace(/^#{1,6}\s+/g, "")
      .replace(/^[-*]\s+/g, "")
      .replace(/\*\*/g, "")
      .slice(0, 110);

  return (
    <Link
      href={href}
      className="group block h-full rounded-xl border border-border bg-background p-5 hover:border-primary/40 hover:shadow-md transition-all"
    >
      <div className="flex items-baseline justify-between mb-2">
        <span
          className="text-[10px] font-extrabold tabular-nums tracking-widest"
          style={{ color: accent }}
        >
          STEP {stepIndex.toString().padStart(2, "0")}
        </span>
        {done ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
            <Check className="h-3 w-3" />
            Done
          </span>
        ) : (
          <ArrowRight className="h-3.5 w-3.5 text-foreground-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
        )}
      </div>
      <h3 className="font-display font-extrabold text-lg leading-tight mb-2">
        {title}
      </h3>
      <p className="text-sm text-foreground-muted leading-snug line-clamp-3">
        {preview}
        {previewText.length > 110 ? "…" : ""}
      </p>
    </Link>
  );
}
