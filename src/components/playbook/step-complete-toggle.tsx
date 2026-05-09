"use client";

/**
 * Inline "Mark as done" toggle. Updates localStorage progress and also
 * marks this step as last-visited (so the resume banner can deep-link
 * here from /playbook landing).
 */
import * as React from "react";
import { Check, Square } from "lucide-react";
import { usePlaybookProgress } from "@/lib/playbook-progress";
import { cn } from "@/lib/utils";

export function StepCompleteToggle({
  stageSlug,
  stepId,
}: {
  stageSlug: string;
  stepId: string;
}) {
  const { isDone, setDone, visit } = usePlaybookProgress();
  const done = isDone(stageSlug, stepId);

  // Mark as last-visited on mount
  React.useEffect(() => {
    visit(stageSlug, stepId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageSlug, stepId]);

  return (
    <button
      type="button"
      onClick={() => setDone(stageSlug, stepId, !done)}
      className={cn(
        "inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold transition-colors",
        done
          ? "bg-primary text-white hover:bg-primary/90"
          : "bg-background-alt text-foreground-muted hover:bg-foreground-muted/15 hover:text-foreground"
      )}
      aria-pressed={done}
    >
      {done ? <Check className="h-3 w-3" /> : <Square className="h-3 w-3" />}
      {done ? "Done" : "Mark as done"}
    </button>
  );
}
