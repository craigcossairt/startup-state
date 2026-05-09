"use client";

/**
 * Global persona hook. Returns the user's current persona regardless
 * of what page they're on, reading URL params first (truthful for
 * deep-links) and falling back to localStorage (so nav-links that
 * drop search params don't visibly drop the persona).
 *
 * Re-reads on:
 *  - searchParams change (built-in via useSearchParams)
 *  - "persona-changed" custom event (dispatched by persona-bar +
 *    the chat panel's setPlaybookPersona tool when LS changes)
 *  - "storage" event (cross-tab updates)
 */
import * as React from "react";
import {
  EMPTY_PERSONA,
  STAGES,
  paramsToPersona,
  type Persona,
} from "./persona";

const STORAGE_KEY = "startup_state.persona";

export function useGlobalPersona(
  searchParams: URLSearchParams | { has(k: string): boolean; get(k: string): string | null; getAll(k: string): string[] }
): Persona {
  // Tick whenever localStorage updates (same-tab via custom event,
  // cross-tab via "storage")
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener("persona-changed", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("persona-changed", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  return React.useMemo(() => {
    // URL wins when present
    if (searchParams.has("stage")) {
      return paramsToPersona(searchParams as URLSearchParams);
    }
    // Otherwise consult localStorage
    if (typeof window === "undefined") return EMPTY_PERSONA;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Persona>;
        if (
          parsed.stage &&
          (STAGES as readonly string[]).includes(parsed.stage)
        ) {
          return {
            stage: parsed.stage as Persona["stage"],
            sector:
              (parsed.sector as Persona["sector"]) ?? EMPTY_PERSONA.sector,
            region:
              (parsed.region as Persona["region"]) ?? EMPTY_PERSONA.region,
            communities: Array.isArray(parsed.communities)
              ? (parsed.communities as Persona["communities"])
              : [],
            goal: (parsed.goal as Persona["goal"]) ?? EMPTY_PERSONA.goal,
            revenue:
              (parsed.revenue as Persona["revenue"]) ?? EMPTY_PERSONA.revenue,
          };
        }
      }
    } catch {
      /* localStorage may be disabled or corrupt */
    }
    return EMPTY_PERSONA;
    // version forces re-evaluation when LS changes via custom events;
    // searchParams.toString() handles URL changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, version]);
}

/** Dispatch this event whenever you write to the persona LS row so
 *  every useGlobalPersona consumer in the tab re-reads. */
export function dispatchPersonaChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("persona-changed"));
}
