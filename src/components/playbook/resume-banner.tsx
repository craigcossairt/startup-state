"use client";

/**
 * "Resume where you left off" — surfaces the visitor's last-visited step
 * + total progress, on the Playbook landing only. Hidden until at least
 * one step has been visited.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { usePlaybookProgress } from "@/lib/playbook-progress";

export function ResumeBanner() {
  const { state, totalCompleted } = usePlaybookProgress();
  const sp = useSearchParams();

  if (!state.lastVisitedStepId) return null;

  const href = `/playbook/${state.lastVisitedStepId}${
    sp.toString() ? `?${sp.toString()}` : ""
  }`;

  return (
    <Link
      href={href}
      className="mt-8 inline-flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-5 py-3 hover:bg-white/10 transition-colors group"
    >
      <span className="text-xs uppercase tracking-[0.18em] font-bold text-bright-green">
        Resume
      </span>
      <span className="text-sm text-white/90">
        Pick up where you left off
      </span>
      {totalCompleted > 0 ? (
        <span className="text-xs text-white/60">
          ({totalCompleted} step{totalCompleted === 1 ? "" : "s"} done)
        </span>
      ) : null}
      <ArrowRight className="h-4 w-4 text-white/70 transition-transform group-hover:translate-x-0.5 ml-1" />
    </Link>
  );
}
