"use client";

/**
 * <PersonaQuickPickDropdown>
 *
 * Inline dropdown that switches the active persona on /resources.
 * Sits on the same row as the "X of Y programs" count, replacing the
 * Round 13.1 standalone pill row.
 *
 * "Yourself" remembers your real persona:
 *  - When the user manually sets persona via the persona bar (no
 *    ?demo= active), persona-bar.tsx writes it to STORAGE_KEY_OWN.
 *  - When the user picks a demo persona, ?demo=<id> goes in URL and
 *    STORAGE_KEY_OWN is left untouched.
 *  - When the user picks "Yourself", we read STORAGE_KEY_OWN. If
 *    found, re-apply it — restoring whatever they had before
 *    demo-switching. If not found, clear the persona entirely.
 */
import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Sparkles, Check, ChevronDown } from "lucide-react";
import {
  DEMO_PERSONAS,
  personaToParams,
  STAGES,
  type Persona,
} from "@/lib/persona";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "startup_state.persona";
export const STORAGE_KEY_OWN = "startup_state.persona.own";

function loadOwnPersona(): Persona | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_OWN);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Persona>;
    if (!parsed.stage) return null;
    if (!(STAGES as readonly string[]).includes(parsed.stage as string))
      return null;
    return parsed as Persona;
  } catch {
    return null;
  }
}

export function PersonaQuickPickDropdown() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const activeDemoId = sp.get("demo");
  const [open, setOpen] = React.useState(false);

  const activeLabel = activeDemoId
    ? DEMO_PERSONAS.find((p) => p.id === activeDemoId)?.name ?? "Yourself"
    : "Yourself";

  const writeUrlAndLS = (
    persona: Persona | null,
    demoId: string | undefined
  ) => {
    const next = new URLSearchParams(sp);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"])
      next.delete(key);
    next.delete("community");
    if (persona) {
      const ppp = personaToParams(persona);
      for (const [k, v] of ppp) {
        if (k === "community") next.append(k, v);
        else next.set(k, v);
      }
    }
    if (demoId) next.set("demo", demoId);
    try {
      if (persona) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persona));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      window.dispatchEvent(new CustomEvent("persona-changed"));
    } catch {
      /* ignore */
    }
    router.replace(
      next.toString() ? `${pathname}?${next.toString()}` : pathname,
      { scroll: false }
    );
  };

  const pickDemo = (id: string, persona: Persona) => {
    writeUrlAndLS(persona, id);
    setOpen(false);
  };

  const pickYourself = () => {
    const own = loadOwnPersona();
    writeUrlAndLS(own, undefined);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn(
          "inline-flex items-center gap-1.5 h-7 rounded-full border px-2.5 text-[11px] font-semibold transition-colors",
          activeDemoId
            ? "border-primary bg-accent-soft/40 text-foreground"
            : "border-border bg-background text-foreground-muted hover:text-foreground"
        )}
        aria-label="Switch persona"
      >
        <Sparkles className="h-3 w-3 text-primary" />
        <span className="text-foreground-muted hidden sm:inline">
          Viewing for
        </span>
        <span className="text-foreground font-bold">{activeLabel}</span>
        <ChevronDown className="h-3 w-3 text-foreground-muted" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-40 w-72 rounded-xl border border-border bg-background shadow-lg p-1.5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <div className="px-2 pt-1.5 pb-1">
            <p className="eyebrow !mb-0">Viewing for</p>
            <p className="text-xs text-foreground-muted mt-1 leading-snug">
              Switch personas to see how the directory re-sorts.
            </p>
          </div>

          <div className="mt-1 space-y-0.5">
            <Row
              label="Yourself"
              sublabel={
                loadOwnPersona()
                  ? "Restore your settings"
                  : "Clear the persona"
              }
              active={!activeDemoId}
              onClick={pickYourself}
            />
            <div className="border-t border-border my-1.5" />
            {DEMO_PERSONAS.map((p) => (
              <Row
                key={p.id}
                label={p.name}
                sublabel={p.oneLiner}
                active={activeDemoId === p.id}
                onClick={() => pickDemo(p.id, p.persona)}
              />
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Row({
  label,
  sublabel,
  active,
  onClick,
}: {
  label: string;
  sublabel: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left rounded-lg px-2.5 py-2 transition-colors",
        active ? "bg-accent-soft/30" : "hover:bg-background-alt"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground leading-snug">
            {label}
          </p>
          <p className="text-xs text-foreground-muted leading-snug">
            {sublabel}
          </p>
        </div>
        {active ? (
          <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        ) : null}
      </div>
    </button>
  );
}
