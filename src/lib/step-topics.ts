/**
 * Step → Topic mapping. Used to pre-filter the 213 GOEO programs to
 * a step-relevant candidate pool before the AI synthesis layer picks
 * the 2-4 to cite.
 *
 * Topic strings here MUST match values used in the Resources table's
 * `topics` column (and the existing Goal → Topic map in matching.ts).
 *
 * Some steps have multiple plausible topics — we list them all so the
 * candidate pool is wide enough for Claude to pick from. Empty array
 * means "any topic is fair game" (rare).
 */
export const STEP_TOPICS: Record<string, string[]> = {
  // Thinking of starting
  "find-idea": ["Start a Business", "Entrepreneurship Communities"],
  "business-skills": ["Start a Business", "Entrepreneurship Communities"],

  // Starting my business
  "business-validation": ["Start a Business", "Marketing and Sales", "Entrepreneurship Communities"],
  "build-product": ["Start a Business", "Marketing and Sales"],
  "develop-brand": ["Marketing and Sales"],
  "business-plan-step": ["Start a Business", "Funding"],
  "registration": ["Start a Business"],
  "business-operations": ["Start a Business", "Late Stage Growth"],
  "fund-small-business": ["Funding"],
  "find-space": ["Start a Business", "Late Stage Growth"],
  "pay-taxes": ["Start a Business"],

  // Growing my business
  "join-community": ["Entrepreneurship Communities"],
  "growth-funding": ["Funding", "Late Stage Growth"],
  "strategic-planning": ["Late Stage Growth"],
  "workforce": ["Late Stage Growth"],
  "government-contracts-2": ["Late Stage Growth", "Funding"],
  "international-trade-2": ["International Trade"],
  "relocate-business": ["Late Stage Growth", "Start a Business"],

  // Closing or selling
  "close-business": ["Close or Exit a Business"],
};

/** Get topic candidates for a step; defaults to broad if unknown */
export function topicsForStep(stepId: string): string[] {
  return STEP_TOPICS[stepId] ?? ["Start a Business", "Late Stage Growth"];
}
