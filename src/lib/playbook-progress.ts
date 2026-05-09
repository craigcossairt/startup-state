/**
 * localStorage-backed Playbook progress tracker.
 *
 * Tracks which steps a visitor has marked as done — without auth.
 * Per-device, per-browser. Survives incognito clearing as expected.
 *
 * Storage key:    `startup_state.playbook_progress`
 * Storage shape:  PlaybookProgress (see below)
 *
 * When real auth lands, sign-in triggers a one-shot localStorage →
 * `playbook_user_progress` Supabase table migration. No data lost.
 */
"use client";

import * as React from "react";

const STORAGE_KEY = "startup_state.playbook_progress";

export type PlaybookProgress = {
  /** "<stage_slug>/<step_id>", e.g. "starting/business-validation" */
  completedStepIds: string[];
  lastVisitedStepId?: string;
  lastUpdated: number;
};

const EMPTY: PlaybookProgress = {
  completedStepIds: [],
  lastUpdated: 0,
};

function load(): PlaybookProgress {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<PlaybookProgress>;
    return {
      completedStepIds: Array.isArray(parsed.completedStepIds)
        ? parsed.completedStepIds.filter((s) => typeof s === "string")
        : [],
      lastVisitedStepId:
        typeof parsed.lastVisitedStepId === "string"
          ? parsed.lastVisitedStepId
          : undefined,
      lastUpdated: typeof parsed.lastUpdated === "number" ? parsed.lastUpdated : 0,
    };
  } catch {
    return EMPTY;
  }
}

function save(p: PlaybookProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    // Emit a custom event so other instances of the hook in the same
    // tab can re-read (the native "storage" event doesn't fire same-tab)
    window.dispatchEvent(new CustomEvent("playbook-progress-change"));
  } catch {
    /* localStorage may be disabled (Safari private, full quota) */
  }
}

/**
 * React hook returning the current progress + helpers.
 * Re-renders any subscribed component when progress changes.
 */
export function usePlaybookProgress() {
  const [state, setState] = React.useState<PlaybookProgress>(EMPTY);

  React.useEffect(() => {
    setState(load());
    const onChange = () => setState(load());
    window.addEventListener("playbook-progress-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("playbook-progress-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const stepKey = (stageSlug: string, stepId: string) =>
    `${stageSlug}/${stepId}`;

  const isDone = React.useCallback(
    (stageSlug: string, stepId: string) =>
      state.completedStepIds.includes(stepKey(stageSlug, stepId)),
    [state.completedStepIds]
  );

  // CRITICAL: setDone and visit MUST read live state from localStorage
  // at write time, not from the closed-over `state` snapshot. Multiple
  // components mount this hook (StepCompleteToggle, StepCardLink,
  // ResumeBanner, StageCardLink) and each has its own React state
  // snapshot. If any of them used a stale closure, the LAST setter
  // would clobber the other instances' contributions — which is exactly
  // the bug where marking step B unmarked step A.
  const setDone = React.useCallback(
    (stageSlug: string, stepId: string, done: boolean) => {
      const key = stepKey(stageSlug, stepId);
      const live = load(); // re-read at write time
      const next: PlaybookProgress = {
        ...live,
        completedStepIds: done
          ? live.completedStepIds.includes(key)
            ? live.completedStepIds
            : [...live.completedStepIds, key]
          : live.completedStepIds.filter((s) => s !== key),
        lastUpdated: Date.now(),
      };
      save(next);
    },
    []
  );

  const visit = React.useCallback(
    (stageSlug: string, stepId: string) => {
      const key = stepKey(stageSlug, stepId);
      const live = load(); // re-read at write time
      if (live.lastVisitedStepId === key) return;
      save({ ...live, lastVisitedStepId: key, lastUpdated: Date.now() });
    },
    []
  );

  /** Total completed across all stages */
  const totalCompleted = state.completedStepIds.length;

  /** How many in a particular stage */
  const completedInStage = React.useCallback(
    (stageSlug: string) =>
      state.completedStepIds.filter((s) => s.startsWith(`${stageSlug}/`)).length,
    [state.completedStepIds]
  );

  return {
    state,
    isDone,
    setDone,
    visit,
    totalCompleted,
    completedInStage,
  };
}
