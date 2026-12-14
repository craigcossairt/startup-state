/**
 * The sticky persona bar that lives at the top of every /playbook page.
 *
 * - Empty state: a single "Tell us about your business…" input. Submit
 *   triggers a Claude inference (wired in M4) that fills the persona
 *   fields. In demo mode, the manual profile form is available directly.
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
import { Pencil, RotateCcw, ChevronDown, Sparkles, Loader2, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select as BrandSelect,
  SelectTrigger as BrandSelectTrigger,
  SelectContent as BrandSelectContent,
  SelectItem as BrandSelectItem,
  SelectValue as BrandSelectValue,
} from "@/components/ui/select";
import { SECTOR_COLORS, type SectorEnum } from "@/lib/startup";

type InferResult = {
  persona: Partial<Persona>;
  missing: string[];
};

const STORAGE_KEY = "startup_state.persona";

/**
 * Build a natural-sounding self-description from a Persona, used as the
 * seed message when the user submits the persona via the Refine form
 * (without typing into the NL input). The chat assistant treats this
 * the same as if the user had typed it themselves and replies with
 * suggestNextStep + a "Take me there" chip.
 */
function personaIntro(p: Persona): string {
  const stageWord = (
    {
      Thinking: "thinking about starting",
      Starting: "starting",
      Growing: "growing",
      Closing: "closing or selling",
    } as const
  )[p.stage];
  const community =
    p.communities.length > 0
      ? p.communities.map((c) => c.toLowerCase()).join(", ") + " "
      : "";
  const goal =
    p.goal === "Just exploring"
      ? "I'm just exploring my options."
      : `My main goal right now is to ${p.goal.toLowerCase()}.`;
  const stageLine = `I'm a ${community}${p.sector.toLowerCase()} founder ${stageWord} a business in ${p.region}.`;
  return `${stageLine} ${goal} Where should I start?`;
}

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

/** Mirror key for the user's OWN persona (separate from any active
 *  demo persona). Persona-quick-pick on /resources reads this when
 *  the user clicks "Yourself" to restore their last manually-set
 *  persona instead of clearing entirely. We only write to this key
 *  when the URL has no ?demo= param — i.e. when the user is genuinely
 *  configuring themselves. */
const STORAGE_KEY_OWN = "startup_state.persona.own";

function savePersonaToStorage(p: Persona, isOwn: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    if (isOwn) {
      window.localStorage.setItem(STORAGE_KEY_OWN, JSON.stringify(p));
    }
    // Notify same-tab consumers (chat panel, anywhere else reading via
    // useGlobalPersona) to re-read so they don't lag the bar.
    window.dispatchEvent(new CustomEvent("persona-changed"));
  } catch {
    /* quota or disabled */
  }
}

export function PersonaBar({ canInfer }: { canInfer: boolean }) {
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

  // NL inference state (empty-state path)
  const [nlInput, setNlInput] = React.useState("");
  const [inferring, setInferring] = React.useState(false);
  const [inferred, setInferred] = React.useState<InferResult | null>(null);
  const [inferError, setInferError] = React.useState<string | null>(null);

  // Hydrate from localStorage once on mount if URL has nothing
  React.useEffect(() => {
    if (hasUrlPersona) {
      // URL wins — also save to LS so it persists. The .own mirror is
      // only updated when the URL doesn't carry a demo persona ID
      // (?demo=); demo previews shouldn't overwrite the user's real
      // persona.
      const isOwn = !searchParams.has("demo");
      savePersonaToStorage(personaInUrl, isOwn);
      setHasFilled(true);
      setPersona(personaInUrl);
    } else {
      const stored = loadPersonaFromStorage();
      if (stored) {
        setPersona(stored);
        setHasFilled(true);
        // Reflect in URL so deep-links work — and mirror to .own
        // since this represents the user's own (non-demo) settings.
        const sp = new URLSearchParams(searchParams);
        const ppp = personaToParams(stored);
        for (const key of ["stage", "sector", "region", "goal", "revenue"]) sp.delete(key);
        sp.delete("community");
        for (const [k, v] of ppp) {
          if (k === "community") sp.append(k, v);
          else sp.set(k, v);
        }
        try {
          window.localStorage.setItem(STORAGE_KEY_OWN, JSON.stringify(stored));
        } catch {
          /* ignore */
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
    // Don't mirror demo personas into .own — preserve whatever the
    // user manually had before switching to the demo.
    savePersonaToStorage(next, !searchParams.has("demo"));
  }, [searchParams]);

  const commit = (next: Persona) => {
    setPersona(next);
    setHasFilled(true);
    // commit() is the user's manual save path. Always mirror into
    // .own and clear ?demo= so we treat the new persona as theirs.
    savePersonaToStorage(next, true);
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
    setInferred(null);
    setNlInput("");
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(STORAGE_KEY_OWN);
    }
    const sp = new URLSearchParams(searchParams);
    for (const key of ["stage", "sector", "region", "goal", "revenue", "demo"]) sp.delete(key);
    sp.delete("community");
    router.replace(`${pathname}${sp.toString() ? `?${sp.toString()}` : ""}`, { scroll: false });
  };

  const submitNl = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (inferring) return;
    const text = nlInput.trim();
    if (text.length < 4) return;
    setInferring(true);
    setInferError(null);
    try {
      const resp = await fetch("/api/playbook/infer-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!resp.ok) {
        const j = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `HTTP ${resp.status}`);
      }
      const json = (await resp.json()) as InferResult;
      setInferred(json);
    } catch (e) {
      setInferError((e as Error).message);
    } finally {
      setInferring(false);
    }
  };

  const acceptInference = () => {
    if (!inferred) return;
    const p: Persona = {
      stage: (inferred.persona.stage as Persona["stage"]) ?? EMPTY_PERSONA.stage,
      sector: (inferred.persona.sector as Persona["sector"]) ?? EMPTY_PERSONA.sector,
      region: (inferred.persona.region as Persona["region"]) ?? EMPTY_PERSONA.region,
      communities: (inferred.persona.communities as Persona["communities"]) ?? [],
      goal: (inferred.persona.goal as Persona["goal"]) ?? EMPTY_PERSONA.goal,
      revenue: (inferred.persona.revenue as Persona["revenue"]) ?? EMPTY_PERSONA.revenue,
    };
    commit(p);
    // Seed the chat with the user's NL self-description ONLY on the
    // /playbook landing page — there it kicks off the recommend-a-step
    // flow that's the whole point of the page. On other pages
    // (/playbook/<step>, /resources, /startups) the user's intent is to
    // FILTER the current page, not get teleported elsewhere; opening
    // the chat with a step recommendation contradicts what they asked for.
    const seed = nlInput.trim();
    if (seed && pathname === "/playbook") {
      window.dispatchEvent(
        new CustomEvent("playbook-ask-with-seed", { detail: { text: seed } })
      );
    }
    setInferred(null);
    setNlInput("");
  };

  const editInference = () => {
    if (!inferred) return;
    const p: Persona = {
      stage: (inferred.persona.stage as Persona["stage"]) ?? EMPTY_PERSONA.stage,
      sector: (inferred.persona.sector as Persona["sector"]) ?? EMPTY_PERSONA.sector,
      region: (inferred.persona.region as Persona["region"]) ?? EMPTY_PERSONA.region,
      communities: (inferred.persona.communities as Persona["communities"]) ?? [],
      goal: (inferred.persona.goal as Persona["goal"]) ?? EMPTY_PERSONA.goal,
      revenue: (inferred.persona.revenue as Persona["revenue"]) ?? EMPTY_PERSONA.revenue,
    };
    setPersona(p); // prefill the form
    setInferred(null);
    setOpen(true);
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
        ) : !canInfer ? (
          <>
            <p className="flex-1 text-xs sm:text-sm text-foreground-muted">
              AI autofill requires an Anthropic API key. Set up your profile manually.
            </p>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="shrink-0 rounded-full bg-primary text-white px-4 py-2 text-sm font-semibold"
            >
              {open ? "Close form" : "Open form"}
            </button>
          </>
        ) : (
          <EmptyPrompt
            value={nlInput}
            onChange={setNlInput}
            onSubmit={submitNl}
            onOpenForm={() => setOpen(true)}
            inferring={inferring}
            disabled={open}
          />
        )}
      </div>

      {/* Inference confirmation card */}
      {inferred && !hasFilled ? (
        <ConfirmInferenceCard
          inferred={inferred}
          onAccept={acceptInference}
          onEdit={editInference}
          onDismiss={() => setInferred(null)}
        />
      ) : null}

      {/* Inference error */}
      {inferError && !hasFilled && !inferred ? (
        <div className="border-t border-border bg-background-alt">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-3 text-xs text-foreground-muted">
            Couldn&apos;t infer your persona — {inferError}.{" "}
            <button
              type="button"
              onClick={() => {
                setInferError(null);
                setOpen(true);
              }}
              className="text-primary underline"
            >
              Open the full form
            </button>
          </div>
        </div>
      ) : null}

      {/* Form panel */}
      {open ? (
        <div className="border-t border-border bg-background-alt">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5">
            <PersonaForm
              persona={persona}
              onCommit={(p) => {
                commit(p);
                setOpen(false);
                if (!canInfer) return;
                // Open the Navigator chat with a synthesized intro so
                // the form-only path (user clicked "Open form" instead
                // of using the NL input) lands in the same chat-driven
                // flow as the NL path. Round 11: "Apply isn't opening
                // the Navigator." This is the form-side fix.
                const seed = personaIntro(p);
                window.dispatchEvent(
                  new CustomEvent("playbook-ask-with-seed", {
                    detail: { text: seed },
                  })
                );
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

function EmptyPrompt({
  value,
  onChange,
  onSubmit,
  onOpenForm,
  inferring,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  onOpenForm: () => void;
  inferring: boolean;
  disabled: boolean;
}) {
  // The NL input gets a soft "breathing" glow when idle to draw the eye —
  // founders missed it on first visit. Glow stops while inferring or
  // when the refine form is open below the bar.
  const showGlow = !inferring && !disabled && value.trim().length === 0;
  return (
    <form
      onSubmit={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        onSubmit(e);
      }}
      className={cn(
        "flex items-center gap-2 sm:gap-3 w-full text-sm rounded-full transition-shadow",
        showGlow && "persona-bar-breathing"
      )}
    >
      <Image
        src="/brand/startup-state-mark.svg"
        alt=""
        width={20}
        height={20}
        className="h-5 w-5 shrink-0 opacity-80"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tell us about your business to get a personalized action plan"
        disabled={inferring || disabled}
        className="flex-1 min-w-0 h-8 bg-transparent text-sm placeholder:text-foreground-muted/70 focus:outline-none disabled:opacity-50"
      />
      {inferring ? (
        <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
      ) : value.trim().length > 3 ? (
        <button
          type="submit"
          disabled={disabled}
          className="inline-flex items-center gap-1.5 h-8 rounded-full bg-primary text-white px-3 text-xs font-semibold hover:bg-primary/90 transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Sparkles className="h-3 w-3" />
          Personalize
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenForm}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 h-8 rounded-md bg-background-alt text-foreground-muted px-2.5 text-xs hover:bg-foreground-muted/15 hover:text-foreground transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Pencil className="h-3 w-3" />
          <span className="hidden sm:inline">Open form</span>
        </button>
      )}
    </form>
  );
}

function ConfirmInferenceCard({
  inferred,
  onAccept,
  onEdit,
  onDismiss,
}: {
  inferred: InferResult;
  onAccept: () => void;
  onEdit: () => void;
  onDismiss: () => void;
}) {
  const fields: { key: keyof Persona; label: string; render: () => React.ReactNode }[] = [
    {
      key: "stage",
      label: "Stage",
      render: () =>
        inferred.persona.stage ? (
          <Chip>{STAGE_LABEL[inferred.persona.stage as Persona["stage"]]}</Chip>
        ) : (
          <UnknownPill label="Pick stage" onEdit={onEdit} />
        ),
    },
    {
      key: "sector",
      label: "Sector",
      render: () =>
        inferred.persona.sector ? (
          <Chip>{inferred.persona.sector}</Chip>
        ) : (
          <UnknownPill label="Pick sector" onEdit={onEdit} />
        ),
    },
    {
      key: "region",
      label: "Region",
      render: () =>
        inferred.persona.region ? (
          <Chip>{inferred.persona.region}</Chip>
        ) : (
          <UnknownPill label="Pick region" onEdit={onEdit} />
        ),
    },
    {
      key: "communities",
      label: "Communities",
      render: () =>
        (inferred.persona.communities ?? []).length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {(inferred.persona.communities ?? []).map((c) => (
              <Chip key={c} className="bg-bright-green/20 text-primary">
                {c}
              </Chip>
            ))}
          </div>
        ) : (
          <span className="text-xs text-foreground-muted">None</span>
        ),
    },
    {
      key: "goal",
      label: "Goal",
      render: () =>
        inferred.persona.goal ? (
          <Chip>{inferred.persona.goal}</Chip>
        ) : (
          <UnknownPill label="Pick goal" onEdit={onEdit} />
        ),
    },
    {
      key: "revenue",
      label: "Revenue",
      render: () =>
        inferred.persona.revenue ? (
          <Chip>{inferred.persona.revenue}</Chip>
        ) : (
          <UnknownPill label="Pick revenue" onEdit={onEdit} />
        ),
    },
  ];

  return (
    <div className="border-t border-bright-green/30 bg-gradient-to-b from-bright-green/8 to-transparent">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-primary">
            Here&apos;s what we picked up
          </p>
          <button
            type="button"
            onClick={onDismiss}
            className="ml-auto h-7 w-7 grid place-items-center rounded-md text-foreground-muted hover:bg-background-alt hover:text-foreground transition-colors"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 mb-4">
          {fields.map((f) => (
            <div key={f.key} className="flex items-baseline gap-2 min-w-0">
              <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-foreground-muted shrink-0 w-20">
                {f.label}
              </span>
              <div className="min-w-0 flex-1">{f.render()}</div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex items-center gap-1.5 h-9 rounded-md bg-primary text-white px-4 text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <Check className="h-3.5 w-3.5" />
            Looks right
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 h-9 rounded-md bg-background-alt px-3 text-sm font-semibold hover:bg-foreground-muted/15 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit before saving
          </button>
        </div>
      </div>
    </div>
  );
}

function UnknownPill({ label, onEdit }: { label: string; onEdit: () => void }) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed border-foreground-muted text-foreground-muted text-xs hover:border-primary hover:text-primary transition-colors"
    >
      ? {label}
    </button>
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
        <div className="inline-flex items-center gap-2 text-xs text-foreground-muted">
          Or pick a test persona
          <BrandSelect value="" onValueChange={(v) => v && applyDemo(v)}>
            <BrandSelectTrigger className="!h-7 !text-xs !px-2.5 min-w-[14rem]">
              <BrandSelectValue placeholder="Choose…" />
            </BrandSelectTrigger>
            <BrandSelectContent>
              {DEMO_PERSONAS.map((d) => (
                <BrandSelectItem key={d.id} value={d.id}>
                  {d.name} — {d.oneLiner}
                </BrandSelectItem>
              ))}
            </BrandSelectContent>
          </BrandSelect>
        </div>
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
          <BrandSelect
            value={draft.sector}
            onValueChange={(v) => setDraft({ ...draft, sector: v as Sector })}
          >
            <BrandSelectTrigger className="!h-9 w-full">
              <BrandSelectValue />
            </BrandSelectTrigger>
            <BrandSelectContent>
              {SECTORS.map((s) => (
                <BrandSelectItem
                  key={s}
                  value={s}
                  dotColor={SECTOR_COLORS[s as SectorEnum]}
                >
                  {s}
                </BrandSelectItem>
              ))}
            </BrandSelectContent>
          </BrandSelect>
        </Field>
        <Field label="Region">
          <BrandSelect
            value={draft.region}
            onValueChange={(v) => setDraft({ ...draft, region: v as Region })}
          >
            <BrandSelectTrigger className="!h-9 w-full">
              <BrandSelectValue />
            </BrandSelectTrigger>
            <BrandSelectContent>
              {REGIONS.map((r) => (
                <BrandSelectItem key={r} value={r}>
                  {r}
                </BrandSelectItem>
              ))}
            </BrandSelectContent>
          </BrandSelect>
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
          <BrandSelect
            value={draft.goal}
            onValueChange={(v) => setDraft({ ...draft, goal: v as Goal })}
          >
            <BrandSelectTrigger className="!h-9 w-full">
              <BrandSelectValue />
            </BrandSelectTrigger>
            <BrandSelectContent>
              {GOALS.map((g) => (
                <BrandSelectItem key={g} value={g}>
                  {g}
                </BrandSelectItem>
              ))}
            </BrandSelectContent>
          </BrandSelect>
        </Field>
        <Field label="Revenue">
          <BrandSelect
            value={draft.revenue}
            onValueChange={(v) => setDraft({ ...draft, revenue: v as Revenue })}
          >
            <BrandSelectTrigger className="!h-9 w-full">
              <BrandSelectValue />
            </BrandSelectTrigger>
            <BrandSelectContent>
              {REVENUES.map((r) => (
                <BrandSelectItem key={r} value={r}>
                  {r}
                </BrandSelectItem>
              ))}
            </BrandSelectContent>
          </BrandSelect>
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
