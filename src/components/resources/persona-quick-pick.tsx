"use client";

/**
 * <PersonaQuickPick>
 *
 * Pill row for /resources that lets a visitor switch between the 6
 * bounty test personas in one click. Updates URL params + localStorage
 * + dispatches persona-changed so the rest of the page (PersonaBar,
 * ResourceDirectory, GlobalAskPanel) all re-derive instantly.
 *
 * Reuses Round 8 / Phase 2 demo persona definitions from src/lib/persona.
 */
import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Sparkles, X as XIcon } from "lucide-react";
import {
  DEMO_PERSONAS,
  EMPTY_PERSONA,
  personaToParams,
  type Persona,
} from "@/lib/persona";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "startup_state.persona";

export function PersonaQuickPick() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const activeDemoId = sp.get("demo");

  const apply = (persona: Persona, demoId?: string) => {
    const next = new URLSearchParams(sp);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"])
      next.delete(key);
    next.delete("community");
    const ppp = personaToParams(persona);
    for (const [k, v] of ppp) {
      if (k === "community") next.append(k, v);
      else next.set(k, v);
    }
    if (demoId) next.set("demo", demoId);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persona));
      window.dispatchEvent(new CustomEvent("persona-changed"));
    } catch {
      /* ignore */
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const clear = () => {
    const next = new URLSearchParams(sp);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"])
      next.delete(key);
    next.delete("community");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("persona-changed"));
    } catch {
      /* ignore */
    }
    router.replace(
      next.toString() ? `${pathname}?${next.toString()}` : pathname,
      { scroll: false }
    );
  };

  return (
    <div className="bg-background-alt border-b border-border">
      <div className="mx-auto max-w-[1200px] px-6 py-4 flex items-center gap-2 sm:gap-3 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] font-bold text-foreground-muted shrink-0">
          <Sparkles className="h-3 w-3 text-primary" />
          Viewing for
        </span>
        <button
          onClick={clear}
          className={cn(
            "inline-flex items-center h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
            !activeDemoId
              ? "border-primary bg-accent-soft/40 text-foreground"
              : "border-border bg-background text-foreground-muted hover:text-foreground"
          )}
        >
          Yourself
        </button>
        {DEMO_PERSONAS.map((p) => {
          const active = activeDemoId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => apply(p.persona, p.id)}
              title={`${p.name} — ${p.oneLiner}`}
              className={cn(
                "inline-flex items-center h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
                active
                  ? "border-primary bg-accent-soft/40 text-foreground"
                  : "border-border bg-background text-foreground-muted hover:text-foreground"
              )}
            >
              {p.name}
            </button>
          );
        })}
        {activeDemoId ? (
          <button
            onClick={clear}
            aria-label="Clear demo persona"
            className="ml-auto inline-flex items-center gap-1 h-8 rounded-md px-2 text-xs text-foreground-muted hover:text-foreground"
          >
            <XIcon className="h-3 w-3" /> Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}
