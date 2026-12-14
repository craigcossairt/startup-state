"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import * as Dialog from "@radix-ui/react-dialog";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Send, Minus, Loader2, ArrowRight } from "lucide-react";
import { useGlobalPersona, dispatchPersonaChanged } from "@/lib/use-global-persona";
import { matchResources, type Resource as MatchableResource } from "@/lib/matching";
import { Button } from "@/components/ui/button";
import {
  EMPTY_PERSONA,
  paramsToPersona,
  DEMO_PERSONAS,
  type Persona,
} from "@/lib/persona";

// Re-export the matcher's Resource shape so we can pipe these straight
// into matchResources(persona, resources) for persona-aware sorting.
type Resource = MatchableResource;

type Startup = {
  id: string;
  name: string;
  sector: string;
  stage: string | null;
  region: string | null;
  city: string | null;
  is_hiring: boolean;
  description: string | null;
};

type FilterArgs = {
  sectors?: string[];
  stages?: string[];
  regions?: string[];
  hiringOnly?: boolean;
};

/**
 * Global Ask the Navigator — mounted in the root layout, persists on every
 * page. Fetches resources lazily on first open. Persona is derived from URL
 * params on /navigator; otherwise falls back to the empty exploring persona
 * with a "browsing" demo name.
 */
export function GlobalAskPanel({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [resources, setResources] = React.useState<Resource[] | null>(null);
  const [startups, setStartups] = React.useState<Startup[] | null>(null);
  // Distance (px) the FAB should sit above the bottom of the viewport.
  // When the footer is in view, this tracks the footer's top edge so the
  // FAB docks just above it instead of sitting on top of footer content.
  // Null = use the default Tailwind class (bottom-4 / sm:bottom-6).
  const [dockBottom, setDockBottom] = React.useState<number | null>(null);
  const [input, setInput] = React.useState("");
  const [lastApplied, setLastApplied] = React.useState<FilterArgs | null>(null);
  const appliedToolCallIdsRef = React.useRef<Set<string>>(new Set());
  const chatScrollRef = React.useRef<HTMLDivElement>(null);

  // Hide on the claim flow + admin (out of scope for the public assistant).
  // IMPORTANT: this is computed before any conditional hook calls but
  // returned AFTER all hooks have been declared, to keep call order stable.
  const hideOn =
    pathname.startsWith("/claim") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth");

  const isPlaybook = pathname.startsWith("/playbook");
  const isMap = pathname.startsWith("/startups");
  const isTalent = pathname.startsWith("/careers");

  // The user's persona is GLOBAL — set once on /playbook, applies
  // everywhere. URL-first, localStorage-fallback so nav-links that
  // drop search params don't visibly drop the persona and trigger a
  // spurious "Persona updated:" banner in the chat thread.
  const persona = useGlobalPersona(searchParams);

  const demoId = searchParams.get("demo");
  const demoName = demoId
    ? DEMO_PERSONAS.find((d) => d.id === demoId)?.name
    : undefined;

  // Track the footer's top edge as the user scrolls. When the footer is
  // in viewport, the FAB docks just above it (16px gap) — works for any
  // footer height. When the footer is below viewport, FAB stays at its
  // default fixed position. Throttled with rAF.
  React.useEffect(() => {
    if (hideOn) return;
    // The site footer always lives at the BOTTOM of the document,
    // so target the last <footer> on the page. (Earlier selector
    // was just "footer" which would pick the first one — and the
    // /resources cards previously used <footer> for their action row,
    // causing the FAB to dock halfway up the viewport.)
    const footers = document.querySelectorAll("footer");
    const footer = footers[footers.length - 1];
    if (!footer) return;

    const GAP = 16;
    let raf = 0;

    const update = () => {
      const rect = footer.getBoundingClientRect();
      const vh = window.innerHeight;
      // Detect "page is taller than viewport" so we can distinguish:
      //  (A) short page, footer always visible -> FAB at default corner
      //  (B) long page, scrolled to bottom, footer fills viewport ->
      //      FAB still docked above footer-top (Round 12 bug: prev impl
      //      jumped the FAB back to the bottom corner where it sat on
      //      top of footer content the user was actively reading).
      const pageIsTall =
        document.documentElement.scrollHeight > vh + 100;
      if (rect.top >= vh) {
        // Footer below viewport
        setDockBottom(null);
      } else if (rect.bottom <= vh && !pageIsTall) {
        // Short page, footer fully visible — FAB at default corner
        setDockBottom(null);
      } else {
        // Footer top in viewport (and either footer extends below, or
        // page is tall and we've scrolled to bottom). Dock above its top.
        const desired = vh - rect.top + GAP;
        const max = Math.floor(vh / 2);
        setDockBottom(Math.max(GAP, Math.min(desired, max)));
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname, hideOn]);

  // Pre-fetch resources + startups on mount (NOT on first open).
  // Earlier behavior fetched on first-open, which meant the user's
  // FIRST chat message arrived at the API before the resources had
  // loaded, so the system prompt had an empty catalog and the
  // auto-detect substring scan had nothing to match against — the
  // Navigator would then claim Church and State / Make Utah / Kiln
  // didn't exist on the very first turn after opening. Pre-fetch
  // ensures the catalog is always populated before any send.
  React.useEffect(() => {
    if (hideOn || !enabled) return;
    if (!resources) {
      fetch("/api/resources")
        .then((r) => r.json())
        .then((j) => setResources(j.resources ?? []))
        .catch(() => setResources([]));
    }
    if (!startups) {
      fetch("/api/startups")
        .then((r) => r.json())
        .then((j) => setStartups(j.startups ?? []))
        .catch(() => setStartups([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hideOn, enabled]);

  // Resources to ground the assistant. Send ALL 213 (sorted by
  // persona match so the most-relevant ones are at the top — Claude
  // weighs prefix more heavily than suffix). Round 12: previously
  // capped at 60, which made the chat blind to specific resources
  // when the user asked by name (e.g. "tell me about the Hub at
  // Bridgerland Tech College").
  const topResources = React.useMemo(() => {
    if (!resources) return [];
    return matchResources(persona, resources).map((s) => s.resource);
  }, [resources, persona]);

  // Mirror current state into refs so prepareSendMessagesRequest can
  // always read the latest values at SEND time (not at transport-build
  // time). Without this, the transport's closure captures stale state
  // — specifically: the chat panel mounts BEFORE the /api/resources
  // fetch resolves, useChat captures `transport` once, and sendMessage
  // calls fire with topResources=[] until the user types again. That
  // broke "Tell me about Church and State" on the very first turn.
  const topResourcesRef = React.useRef(topResources);
  const startupsRef = React.useRef(startups);
  const personaRef = React.useRef(persona);
  const pathnameRef = React.useRef(pathname);
  const demoNameRef = React.useRef(demoName);
  React.useEffect(() => {
    topResourcesRef.current = topResources;
  }, [topResources]);
  React.useEffect(() => {
    startupsRef.current = startups;
  }, [startups]);
  React.useEffect(() => {
    personaRef.current = persona;
  }, [persona]);
  React.useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);
  React.useEffect(() => {
    demoNameRef.current = demoName;
  }, [demoName]);

  const transport = React.useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => {
          // Read the visitor's progress on the spot so the assistant
          // doesn't recommend a step they've already finished.
          let completedStepIds: string[] = [];
          if (typeof window !== "undefined") {
            try {
              const raw = window.localStorage.getItem(
                "startup_state.playbook_progress"
              );
              if (raw) {
                const parsed = JSON.parse(raw) as {
                  completedStepIds?: string[];
                };
                if (Array.isArray(parsed.completedStepIds)) {
                  completedStepIds = parsed.completedStepIds;
                }
              }
            } catch {
              /* ignore */
            }
          }
          // Read fresh state at send time (refs, not closure) so a
          // late-arriving /api/resources fetch is reflected on the
          // user's NEXT message — not the one after that.
          const liveResources = topResourcesRef.current;
          const liveStartups = startupsRef.current ?? [];
          const livePersona = personaRef.current;
          const liveDemoName = demoNameRef.current;
          const livePathname = pathnameRef.current;
          return {
            body: {
              messages,
              persona: { ...livePersona, demoName: liveDemoName },
              currentPath: livePathname,
              completedStepIds,
              resources: liveResources.map((r) => ({
                title: r.title,
                description: r.description,
                topics: r.topics,
                communities: r.communities,
                link: r.link,
              })),
              startups: liveStartups.map((s) => ({
                id: s.id,
                name: s.name,
                sector: s.sector,
                stage: s.stage,
                region: s.region,
                city: s.city,
                is_hiring: s.is_hiring,
                description: s.description,
              })),
              ...(typeof body === "object" && body !== null ? body : {}),
            },
          };
        },
      }),
    // Transport is built once; refs above carry live state.
    []
  );

  const { messages, sendMessage, status, error } = useChat({ transport });

  // Track persona changes that happen during an active chat thread.
  // We don't reset the thread (that would lose context), but we DO
  // surface a small "Persona updated: ..." banner inside the chat so
  // the user understands the assistant's next reply will use the new
  // persona — fixes the drift from Round 11 (chat had stale persona).
  const personaSig = `${persona.stage}|${persona.sector}|${persona.region}|${[...persona.communities].sort().join(",")}|${persona.goal}|${persona.revenue}`;
  const prevSigRef = React.useRef<string>(personaSig);
  const [personaUpdates, setPersonaUpdates] = React.useState<
    { afterMessageCount: number; summary: string }[]
  >([]);
  React.useEffect(() => {
    if (prevSigRef.current === personaSig) return;
    prevSigRef.current = personaSig;
    if (messages.length === 0) return; // first set of persona is not an update
    const summary = [
      persona.stage,
      persona.sector,
      persona.region,
      ...persona.communities,
      persona.goal,
    ]
      .filter(Boolean)
      .join(" · ");
    setPersonaUpdates((prev) => [
      ...prev,
      { afterMessageCount: messages.length, summary },
    ]);
  }, [personaSig, messages.length, persona]);

  // Auto-scroll the chat content to the bottom whenever messages or
  // streaming-text changes. Uses a small rAF so layout has settled
  // before we scroll. Targets the inner scrollable div.
  React.useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    const id = requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
    // Stream "text-delta" events bump messages internally; depend on a
    // stable signature so we re-run on each delta without spamming.
  }, [messages, status]);

  // Listen for "open with seeded message" events from elsewhere on the
  // page (e.g. the persona bar's NL-input submit on /playbook landing).
  // The event opens the FAB and immediately sends the seed text as the
  // user's first message, kicking off the assistant's response.
  React.useEffect(() => {
    if (!enabled) return;
    const onSeed = (ev: Event) => {
      const detail = (ev as CustomEvent<{ text?: string }>).detail;
      const text = detail?.text?.trim();
      if (!text) return;
      setOpen(true);
      // Defer the send so the dialog can mount + the transport's
      // current persona snapshot is fresh
      setTimeout(() => {
        sendMessage({ text });
      }, 50);
    };
    window.addEventListener("playbook-ask-with-seed", onSeed as EventListener);
    return () =>
      window.removeEventListener(
        "playbook-ask-with-seed",
        onSeed as EventListener
      );
  }, [enabled, sendMessage]);

  // Watch for tool-call results from the assistant and act on them
  // client-side. Each tool has a deduped handler keyed on toolCallId.
  React.useEffect(() => {
    for (const msg of messages) {
      for (const part of msg.parts) {
        const partType = (part as { type?: string }).type ?? "";
        const tcId = (part as { toolCallId?: string }).toolCallId;
        if (!tcId || appliedToolCallIdsRef.current.has(tcId)) continue;

        // applyMapFilters → push URL on /startups (no-op elsewhere)
        if (partType === "tool-applyMapFilters" && pathname.startsWith("/startups")) {
          const inp = (part as { input?: FilterArgs }).input;
          if (!inp) continue;
          appliedToolCallIdsRef.current.add(tcId);
          const sp = new URLSearchParams(searchParams);
          for (const k of ["sector", "stage", "region", "revenue", "hiring"]) sp.delete(k);
          for (const v of inp.sectors ?? []) sp.append("sector", v);
          for (const v of inp.stages ?? []) sp.append("stage", v);
          for (const v of inp.regions ?? []) sp.append("region", v);
          if (inp.hiringOnly) sp.set("hiring", "true");
          router.replace(`/startups?${sp.toString()}`, { scroll: false });
          setLastApplied(inp);
          continue;
        }

        // recommendStep — DON'T auto-navigate.
        // The chat bubble renders a chip-button so the user clicks
        // through deliberately. Mark as "applied" so we don't re-render.
        if (partType === "tool-recommendStep") {
          appliedToolCallIdsRef.current.add(tcId);
          continue;
        }

        // setPlaybookPersona → update URL + localStorage so the persona bar
        // and the rest of the site see it instantly
        if (partType === "tool-setPlaybookPersona") {
          const inp = (part as {
            input?: {
              stage?: string;
              sector?: string;
              region?: string;
              communities?: string[];
              goal?: string;
            };
          }).input;
          if (!inp) continue;
          appliedToolCallIdsRef.current.add(tcId);
          const sp = new URLSearchParams(searchParams);
          if (inp.stage) sp.set("stage", inp.stage);
          if (inp.sector) sp.set("sector", inp.sector);
          if (inp.region) sp.set("region", inp.region);
          if (inp.goal) sp.set("goal", inp.goal);
          if (inp.communities && inp.communities.length > 0) {
            sp.delete("community");
            for (const c of inp.communities) sp.append("community", c);
          }
          // Persist to LS so it survives navigation off the current page
          try {
            const stored = window.localStorage.getItem("startup_state.persona");
            const merged = {
              ...(stored ? JSON.parse(stored) : {}),
              ...inp,
            };
            window.localStorage.setItem(
              "startup_state.persona",
              JSON.stringify(merged)
            );
            dispatchPersonaChanged();
          } catch {
            /* localStorage may be disabled */
          }
          router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
          continue;
        }
      }
    }
  }, [messages, pathname, router, searchParams]);
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || status === "streaming") return;
    sendMessage({ text: input.trim() });
    setInput("");
  };

  const hasPersona = searchParams.has("stage");
  const suggestions = React.useMemo(
    () =>
      buildSuggestions({
        persona,
        isMap,
        isTalent,
        isPlaybook,
        hasPersona,
      }),
    [persona, isMap, isTalent, isPlaybook, hasPersona]
  );

  const heading =
    isMap
      ? "Ask about Utah"
      : isTalent
      ? "Ask about hiring companies"
      : "Ask the Navigator";

  // Now that all hooks have run, we can safely short-circuit.
  if (hideOn) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed right-4 sm:right-6 z-30 inline-flex items-center gap-2 h-11 sm:h-12 rounded-full bg-midnight text-white pl-2.5 pr-4 sm:pl-3 sm:pr-5 shadow-lg hover:bg-onyx transition-[bottom] duration-200 group bottom-4 sm:bottom-6"
        style={dockBottom !== null ? { bottom: `${dockBottom}px` } : undefined}
        aria-label="Ask the Navigator"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white">
          <Image
            src="/brand/startup-state-mark.svg"
            alt=""
            width={18}
            height={18}
            className="h-[18px] w-[18px]"
          />
        </span>
        <span className="font-display font-bold text-sm">
          Ask the Navigator
        </span>
      </button>

      <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
        <Dialog.Portal>
          <Dialog.Content
            onInteractOutside={(e) => e.preventDefault()}
            className={`fixed z-40 ${enabled ? "inset-0 sm:inset-auto sm:right-3 sm:top-[7.25rem] sm:bottom-3 sm:left-auto" : "inset-x-3 bottom-3 sm:left-auto rounded-2xl border border-border shadow-2xl"} sm:w-[28rem] sm:max-w-[calc(100vw-1.5rem)] bg-background sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl flex flex-col data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right`}
          >
            <header className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <Image
                  src="/brand/startup-state-mark.svg"
                  alt=""
                  width={18}
                  height={18}
                />
                <Dialog.Title className="font-display font-extrabold text-sm">{heading}</Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Minimize"
                className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt"
              >
                <Minus className="h-4 w-4" />
              </Dialog.Close>
            </header>

            {!enabled ? (
              <div className="p-5 space-y-4 text-sm leading-relaxed">
                <Dialog.Description>
                  Live chat is off in this demo. Running the Navigator on your own
                  site requires an Anthropic API key.
                </Dialog.Description>
                <div className="flex flex-wrap gap-4 text-primary font-semibold underline">
                  <Link href="/resources" onClick={() => setOpen(false)}>Browse programs</Link>
                  <Link href="/playbook" onClick={() => setOpen(false)}>Open the Playbook</Link>
                </div>
              </div>
            ) : (
              <>
                <div className="px-5 pt-3 pb-2 border-b border-border">
                  <p className="text-[11px] text-foreground-muted leading-relaxed">
                    Grounded in Utah&apos;s state-supported resources + the live
                    startup directory. I can apply filters to your map.
                    {demoName ? ` Demo as ${demoName}.` : ""}
                  </p>
                  {lastApplied && isMap && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-accent-soft/40 px-2.5 py-1 text-[10px] font-semibold text-foreground">
                      Map filtered: {describeApplied(lastApplied)}
                    </p>
                  )}
                </div>

                <div
                  ref={chatScrollRef}
                  className="flex-1 overflow-y-auto px-5 py-4 space-y-3"
                >
                  {messages.length === 0 && (
                    <div className="space-y-2">
                      <p className="eyebrow !mb-1">Try asking</p>
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => sendMessage({ text: s })}
                          className="block w-full text-left text-sm px-3 py-2 rounded-lg border border-border hover:bg-background-alt hover:border-primary/30 transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}

                  {messages.map((m, idx) => (
                    <React.Fragment key={m.id}>
                      <Bubble message={m} />
                      {/* Show persona-update banner just before the next
                          message after the change happened */}
                      {personaUpdates
                        .filter((u) => u.afterMessageCount === idx + 1)
                        .map((u, i) => (
                          <PersonaUpdateBanner key={`${idx}-${i}`} summary={u.summary} />
                        ))}
                    </React.Fragment>
                  ))}

                  {status === "streaming" && (
                    <div className="flex items-center gap-2 text-foreground-muted text-xs">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Thinking…
                    </div>
                  )}

                  {error && (
                    <p className="text-xs text-red-600">
                      Error: {error.message ?? "something went wrong"}
                    </p>
                  )}
                </div>

                <form
                  onSubmit={submit}
                  className="border-t border-border p-3 flex items-center gap-2"
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask anything about Utah's resources…"
                    className="flex-1 h-10 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!input.trim() || status === "streaming"}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

// Filler openers we strip from assistant text (the model adds these
// after tool calls; the user finds them annoying — see Round 11.7).
const FILLER_OPENERS_RE =
  /^(perfect|great(?:\s+question)?|sure(?:\s+thing)?|absolutely|of course|got it|awesome|nice|excellent)\s*[!.]\s*/i;

function joinTextParts(parts: string[]): string {
  // Walk text parts, joining with intelligent spacing so consecutive
  // emissions across tool boundaries don't render as "launch.I've taken".
  // Also strip filler openers from any part after the first (the model
  // tends to restart with "Perfect." etc. after a tool call).
  let out = "";
  for (let i = 0; i < parts.length; i++) {
    let chunk = parts[i];
    if (i > 0) {
      // Strip filler at start of this chunk
      chunk = chunk.replace(FILLER_OPENERS_RE, "");
    }
    if (out.length === 0) {
      out = chunk;
      continue;
    }
    // If the previous output ended with a sentence terminator and the
    // next chunk begins with a letter, ensure exactly one space between.
    const prevEnd = out.slice(-1);
    const nextStart = chunk.slice(0, 1);
    const needsSpace =
      /[.!?,;:]/.test(prevEnd) && /[A-Za-z0-9*_(\[]/.test(nextStart);
    if (needsSpace && !chunk.startsWith(" ") && !chunk.startsWith("\n")) {
      out += " ";
    }
    out += chunk;
  }
  // Final pass: strip filler at the very start (in case the entire
  // first chunk was a filler opener)
  return out.replace(FILLER_OPENERS_RE, "");
}

function Bubble({ message }: { message: UIMessage }) {
  const role = message.role;
  const textParts = message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text);
  const text = role === "assistant" ? joinTextParts(textParts) : textParts.join("");

  // Tool-result chips — recommendStep renders as a "Take me there →"
  // button rather than auto-navigating. User stays in control.
  // Dedupe by href so two recommendStep calls in a single turn pointing
  // at the same destination collapse to one chip (defense in depth on
  // top of the system-prompt rule "at most once per turn").
  type StepNavOutput = { href: string; stage?: string; step_id?: string | null; why?: string };
  type ToolPart = { type: string; toolCallId: string; output?: StepNavOutput };
  const stepNavTools: ToolPart[] = (() => {
    const seen = new Set<string>();
    const out: ToolPart[] = [];
    for (const raw of message.parts) {
      const p = raw as ToolPart;
      if (p.type !== "tool-recommendStep") continue;
      const href = p.output?.href;
      if (!href || seen.has(href)) continue;
      seen.add(href);
      out.push(p);
    }
    return out;
  })();

  if (!text && stepNavTools.length === 0) return null;
  return (
    <div className={role === "user" ? "flex justify-end" : "flex justify-start"}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          role === "user"
            ? "bg-primary text-white"
            : "bg-background-alt text-foreground"
        }`}
      >
        {role === "assistant" ? (
          <>
            {text ? <Markdown text={text} /> : null}
            {stepNavTools.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {stepNavTools.map((p) =>
                  p.output ? (
                    <StepNavChip
                      key={p.toolCallId}
                      href={p.output.href}
                      why={p.output.why}
                    />
                  ) : null
                )}
              </div>
            ) : null}
          </>
        ) : (
          <span className="whitespace-pre-wrap">{text}</span>
        )}
      </div>
    </div>
  );
}

function PersonaUpdateBanner({ summary }: { summary: string }) {
  return (
    <div className="flex justify-center my-1">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bright-green/15 text-primary text-[11px] font-semibold">
        <span className="opacity-70 font-normal">Persona updated:</span>
        <span>{summary}</span>
      </div>
    </div>
  );
}

function StepNavChip({ href, why }: { href: string; why?: string }) {
  const sp = useSearchParams();
  const qs = sp.toString();
  const target = qs ? `${href}?${qs}` : href;
  return (
    // CRITICAL: <Link> keeps the chat thread alive across navigation.
    // <a> triggered a full page reload, unmounting the GlobalAskPanel
    // (which lives in the root layout) and wiping all messages —
    // user reported "chat history erased" after clicking this chip.
    <Link
      href={target}
      className="inline-flex items-center gap-1.5 h-9 rounded-md bg-primary px-3.5 text-xs font-semibold text-white hover:bg-primary/90 transition-colors"
      title={why}
    >
      Take me there
      <ArrowRight className="h-3 w-3" />
    </Link>
  );
}

function Markdown({ text }: { text: string }) {
  const html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br/>");
  return (
    <div
      className="space-y-2 [&_strong]:text-midnight [&_strong]:font-bold"
      dangerouslySetInnerHTML={{ __html: `<p>${html}</p>` }}
    />
  );
}

function describeApplied(f: FilterArgs): string {
  const bits: string[] = [];
  if (f.sectors?.length) bits.push(f.sectors.join(", "));
  if (f.stages?.length) bits.push(f.stages.join("/"));
  if (f.regions?.length) bits.push(f.regions.join(", "));
  if (f.hiringOnly) bits.push("hiring only");
  return bits.length ? bits.join(" · ") : "all startups";
}

/**
 * Plain-language starter prompts. Persona-aware on the Playbook + Map
 * surfaces — they're built from stage + goal + community combinations,
 * NOT from generic VC jargon (no SBIR/STTR unless the user asks). Cap
 * at 4. The first slot is always a "where do I start" call so there's
 * a one-click path to a recommendation even when the user is staring
 * blankly at the chat.
 */
function buildSuggestions({
  persona,
  isMap,
  isTalent,
  isPlaybook,
  hasPersona,
}: {
  persona: Persona;
  isMap: boolean;
  isTalent: boolean;
  isPlaybook: boolean;
  hasPersona: boolean;
}): string[] {
  const out: string[] = [];

  if (isPlaybook && hasPersona) {
    // Playbook with a real persona — use stage + goal + community
    out.push("What should I do this week?");

    if (persona.goal === "Find funding") {
      out.push("Walk me through Utah's funding programs in plain English.");
    } else if (persona.goal === "Get first customers") {
      out.push("How do other Utah founders in my sector landed first customers?");
    } else if (persona.goal === "Hire") {
      out.push("Which Utah programs help with hiring and workforce?");
    } else if (persona.goal === "Expand internationally") {
      out.push("What's involved in selling internationally from Utah?");
    } else {
      out.push("Help me figure out the right next step.");
    }

    if (persona.communities.length > 0) {
      const c = persona.communities[0].toLowerCase();
      out.push(`Are there programs specifically for ${c} founders?`);
    } else if (persona.region && persona.region !== "Wasatch Front") {
      out.push(`Are there programs specifically for ${persona.region}?`);
    } else {
      out.push("Which of these is the easiest to start with?");
    }
  } else if (isPlaybook) {
    // Playbook without persona — recommend personalizing first
    out.push("Where should I start?");
    out.push("How do I personalize this for my business?");
    out.push("What resources does Utah have for founders?");
  } else if (isMap) {
    if (hasPersona && persona.sector !== "Other") {
      out.push(`Show me ${persona.sector} companies in Utah.`);
    } else {
      out.push("Show me bio companies that are hiring.");
    }
    out.push("Which Utah cities have the most startups?");
    out.push("What sectors are growing fastest in Utah?");
  } else if (isTalent) {
    out.push("Which Utah companies are hiring right now?");
    if (hasPersona && persona.sector !== "Other") {
      out.push(`Which ${persona.sector} companies are hiring?`);
    } else {
      out.push("Which Utah companies are hiring software engineers?");
    }
    out.push("What benefits do Utah startups typically offer relocators?");
  } else {
    out.push("What makes Utah the best state to start a company?");
    out.push("How do I figure out which state programs apply to me?");
    out.push("How do I claim my company's listing?");
  }
  return out.slice(0, 4);
}
