/**
 * The sticky persona bar that lives at the top of every /playbook page.
 *
 * - Empty state: a single "Tell us about your business…" input. Submit
 *   triggers a Claude inference (wired in M4) that fills the persona
 *   fields. For now the input is decorative; the form expand still works.
 * - Filled state: persona summary chips + Edit + Reset.
 * - Edit panel expands inline (no modal): 6-field form + demo persona
 *   dropdown.
 *
 * Persona round-trips via URL params (existing pattern) AND localStorage
 * so a returning visitor's persona is preloaded across sessions.
 */
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  COMMUNITIES,
  DEMO_PERSONAS,
  EMPTY_PERSONA,
  GOALS,
  REGIONS,
  REVENUES,
  SECTORS,
  STAGES,
  STAGE_LABEL,
  type Community,
  type Goal,
  type Persona,
  type Region,
  type Revenue,
  type Sector,
  type Stage,
  paramsToPersona,
  personaToParams,
} from "@/lib/persona";
import { Pencil, RotateCcw, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "startup_state.persona";

function loadPersonaFromStorage(): Persona | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Persona>;
    if (!parsed.stage) return null;
    // Trust the parsed shape lightly — we sanity-check via STAGES inclusion
    if (!(STAGES as readonly string[]).includes(parsed.stage as string)) return null;
    return parsed as Persona;
  } catch {
    return null;
  }
}

function savePersonaToStorage(p: Persona) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* quota or disabled */
  }
}

export function PersonaBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Source of truth: URL params, with localStorage as a fallback for
  // visitors arriving with no params (e.g. typing /playbook directly).
  const personaInUrl = paramsToPersona(searchParams);
  const hasUrlPersona = searchParams.has("stage");
  const [hasFilled, setHasFilled] = React.useState<boolean>(hasUrlPersona);
  const [persona, setPersona] = React.useState<Persona>(personaInUrl);
  const [open, setOpen] = React.useState(false);

  // Hydrate from localStorage once on mount if URL has nothing
  React.useEffect(() => {
    if (hasUrlPersona) {
      // URL wins — also save to LS so it persists
      savePersonaToStorage(personaInUrl);
      setHasFilled(true);
      setPersona(personaInUrl);
    } else {
      const stored = loadPersonaFromStorage();
      if (stored) {
        setPersona(stored);
        setHasFilled(true);
        // Reflect in URL so deep-links work
        const sp = new URLSearchParams(searchParams);
        const ppp = personaToParams(stored);
        for (const key of ["stage", "sector", "region", "goal", "revenue"]) sp.delete(key);
        sp.delete("community");
        for (const [k, v] of ppp) {
          if (k === "community") sp.append(k, v);
          else sp.set(k, v);
        }
        router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync state when URL changes (e.g. demo persona switcher fires)
  React.useEffect(() => {
    if (!searchParams.has("stage")) return;
    const next = paramsToPersona(searchParams);
    setPersona(next);
    setHasFilled(true);
    savePersonaToStorage(next);
  }, [searchParams]);

  const commit = (next: Persona) => {
    setPersona(next);
    setHasFilled(true);
    savePersonaToStorage(next);
    const sp = new URLSearchParams(searchParams);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"]) sp.delete(key);
    sp.delete("community");
    const ppp = personaToParams(next);
    for (const [k, v] of ppp) {
      if (k === "community") sp.append(k, v);
      else sp.set(k, v);
    }
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  const reset = () => {
    setHasFilled(false);
    setPersona(EMPTY_PERSONA);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    const sp = new URLSearchParams(searchParams);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"]) sp.delete(key);
    sp.delete("community");
    router.replace(`${pathname}${sp.toString() ? `?${sp.toString()}` : ""}`, { scroll: false });
  };

  return (
    <div className="sticky top-14 z-20 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-2.5 flex items-center gap-2 sm:gap-3">
        {hasFilled ? (
          <FilledSummary
            persona={persona}
            onToggle={() => setOpen((v) => !v)}
            onReset={reset}
            isOpen={open}
          />
        ) : (
          <EmptyPrompt onStart={() => setOpen(true)} />
        )}
      </div>
      {open ? (
        <div className="border-t border-border bg-background-alt">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5">
            <PersonaForm
              persona={persona}
              onCommit={(p) => {
                commit(p);
                setOpen(false);
              }}
              onCancel={() => setOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** -------------------- Summary states -------------------- */

function EmptyPrompt({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex items-center gap-3 w-full text-sm">
      <Image
        src="/brand/startup-state-mark.svg"
        alt=""
        width={20}
        height={20}
        className="h-5 w-5 shrink-0 opacity-80"
      />
      <span className="text-foreground-muted truncate">
        <span className="hidden sm:inline">Tell us about your business so we can personalize this. </span>
        <span className="sm:hidden">Personalize this Playbook. </span>
      </span>
      <button
        type="button"
        onClick={onStart}
        className="ml-auto inline-flex items-center gap-1.5 h-8 rounded-full bg-primary text-white px-3 text-xs font-semibold hover:bg-primary/90 transition-colors shrink-0"
      >
        <Pencil className="h-3 w-3" />
        Personalize
      </button>
    </div>
  );
}

function FilledSummary({
  persona,
  onToggle,
  onReset,
  isOpen,
}: {
  persona: Persona;
  onToggle: () => void;
  onReset: () => void;
  isOpen: boolean;
}) {
  return (
    <>
      <Image
        src="/brand/startup-state-mark.svg"
        alt=""
        width={20}
        height={20}
        className="h-5 w-5 shrink-0 opacity-80"
      />
      <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-foreground-muted shrink-0">
        You
      </span>
      <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 scrollbar-thin">
        <Chip>{STAGE_LABEL[persona.stage]}</Chip>
        <Chip>{persona.sector}</Chip>
        <Chip>{persona.region}</Chip>
        {persona.communities.map((c) => (
          <Chip key={c} className="bg-bright-green/20 text-primary">
            {c}
          </Chip>
        ))}
        <Chip>{persona.goal}</Chip>
        <Chip>{persona.revenue}</Chip>
      </div>
      <div className="flex items-center gap-1 shrink-0 ml-auto">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 h-8 rounded-md px-2 text-xs text-foreground-muted hover:bg-background-alt hover:text-foreground transition-colors"
          aria-label="Clear persona"
        >
          <RotateCcw className="h-3 w-3" />
          <span className="hidden sm:inline">Clear</span>
        </button>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 h-8 rounded-md bg-background-alt px-2.5 text-xs font-semibold hover:bg-foreground-muted/15 transition-colors"
          aria-expanded={isOpen}
        >
          <Pencil className="h-3 w-3" />
          <span className="hidden sm:inline">Edit</span>
          <ChevronDown
            className={cn(
              "h-3 w-3 transition-transform",
              isOpen ? "rotate-180" : ""
            )}
          />
        </button>
      </div>
    </>
  );
}

function Chip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full bg-background-alt text-xs whitespace-nowrap",
        className
      )}
    >
      {children}
    </span>
  );
}

/** -------------------- Form -------------------- */

function PersonaForm({
  persona,
  onCommit,
  onCancel,
}: {
  persona: Persona;
  onCommit: (p: Persona) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = React.useState<Persona>(persona);

  // Apply demo persona instantly on selection
  const applyDemo = (id: string) => {
    const dp = DEMO_PERSONAS.find((d) => d.id === id);
    if (dp) setDraft(dp.persona);
  };

  const toggleCommunity = (c: Community) => {
    setDraft((d) => ({
      ...d,
      communities: d.communities.includes(c)
        ? d.communities.filter((x) => x !== c)
        : [...d.communities, c],
    }));
  };

  return (
    <div className="space-y-5">
      {/* Demo dropdown — for judging/testing */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-foreground-muted">
          Refine your persona
        </p>
        <label className="inline-flex items-center gap-2 text-xs text-foreground-muted">
          Or pick a test persona
          <select
            onChange={(e) => e.target.value && applyDemo(e.target.value)}
            defaultValue=""
            className="rounded-md border border-border bg-background px-2 h-7 text-xs"
          >
            <option value="" disabled>
              Choose…
            </option>
            {DEMO_PERSONAS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.oneLiner}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Field grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
        <Field label="Stage">
          <Pills
            options={STAGES as unknown as Stage[]}
            value={draft.stage}
            onChange={(v) => setDraft({ ...draft, stage: v })}
            renderLabel={(s) => STAGE_LABEL[s]}
          />
        </Field>
        <Field label="Sector">
          <select
            value={draft.sector}
            onChange={(e) => setDraft({ ...draft, sector: e.target.value as Sector })}
            className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Region">
          <select
            value={draft.region}
            onChange={(e) => setDraft({ ...draft, region: e.target.value as Region })}
            className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Communities">
          <div className="flex flex-wrap gap-1.5">
            {COMMUNITIES.map((c) => {
              const on = draft.communities.includes(c);
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleCommunity(c)}
                  className={cn(
                    "inline-flex items-center px-2.5 h-7 rounded-full text-xs border transition-colors",
                    on
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border text-foreground-muted hover:border-foreground-muted"
                  )}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Goal">
          <select
            value={draft.goal}
            onChange={(e) => setDraft({ ...draft, goal: e.target.value as Goal })}
            className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            {GOALS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Revenue">
          <select
            value={draft.revenue}
            onChange={(e) => setDraft({ ...draft, revenue: e.target.value as Revenue })}
            className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm"
          >
            {REVENUES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 rounded-md px-4 text-sm font-semibold text-foreground-muted hover:bg-background hover:text-foreground transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onCommit(draft)}
          className="h-9 rounded-md bg-primary text-white px-4 text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="eyebrow !mb-0 !text-[0.6rem]">{label}</p>
      {children}
    </div>
  );
}

function Pills<T extends string>({
  options,
  value,
  onChange,
  renderLabel,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  renderLabel?: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => onChange(o)}
          className={cn(
            "inline-flex items-center px-2.5 h-7 rounded-full text-xs border transition-colors",
            o === value
              ? "border-primary bg-primary text-white font-semibold"
              : "border-border text-foreground-muted hover:border-foreground-muted"
          )}
        >
          {renderLabel ? renderLabel(o) : o}
        </button>
      ))}
    </div>
  );
}
