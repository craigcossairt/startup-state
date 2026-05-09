"use client";

import * as React from "react";
import Image from "next/image";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import * as Dialog from "@radix-ui/react-dialog";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Send, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EMPTY_PERSONA,
  paramsToPersona,
  DEMO_PERSONAS,
  type Persona,
} from "@/lib/persona";

type Resource = {
  id: number;
  title: string;
  description: string | null;
  topics: string[];
  communities: string[];
  link: string | null;
};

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
export function GlobalAskPanel() {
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

  const persona: Persona = isPlaybook
    ? paramsToPersona(searchParams)
    : EMPTY_PERSONA;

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
    const footer = document.querySelector("footer");
    if (!footer) return;

    const GAP = 16;
    let raf = 0;

    const update = () => {
      const rect = footer.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top >= vh) {
        // Footer fully below viewport — FAB at default
        setDockBottom(null);
      } else {
        // Footer top has crossed into viewport — dock above its top edge.
        // Clamp to viewport bounds so we never push the FAB off screen.
        const desired = vh - rect.top + GAP;
        const max = vh - 64; // never higher than 64px from top of viewport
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

  // Fetch resources + startups on first open (cached for the session)
  React.useEffect(() => {
    if (!open) return;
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
  }, [open, resources, startups]);

  // Top 25 resources to ground the assistant — for /navigator we'd ideally
  // pass the filtered set, but globally we just send the full resource list
  // (truncated to keep the prompt under control).
  const topResources = React.useMemo(() => {
    if (!resources) return [];
    return resources.slice(0, 25);
  }, [resources]);

  const transport = React.useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            messages,
            persona: { ...persona, demoName },
            resources: topResources.map((r) => ({
              title: r.title,
              description: r.description,
              topics: r.topics,
              communities: r.communities,
              link: r.link,
            })),
            startups: (startups ?? []).map((s) => ({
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
        }),
      }),
    [persona, demoName, topResources, startups]
  );

  const { messages, sendMessage, status, error } = useChat({ transport });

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

        // goToPlaybookStep / suggestNextStep → navigate
        if (
          partType === "tool-goToPlaybookStep" ||
          partType === "tool-suggestNextStep"
        ) {
          const out = (part as { output?: { href?: string } }).output;
          if (!out?.href) continue;
          appliedToolCallIdsRef.current.add(tcId);
          // Forward existing persona params through
          const qs = searchParams.toString();
          router.push(qs ? `${out.href}?${qs}` : out.href);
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

  const suggestions = React.useMemo(
    () => buildSuggestions({ persona, isMap, isTalent, isPlaybook }),
    [persona, isMap, isTalent, isPlaybook]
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
            className="fixed inset-0 z-40 sm:inset-auto sm:right-3 sm:top-[7.25rem] sm:bottom-3 sm:left-auto sm:w-[28rem] sm:max-w-[calc(100vw-1.5rem)] bg-background sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl flex flex-col data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right"
          >
            <header className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <Image
                  src="/brand/startup-state-mark.svg"
                  alt=""
                  width={18}
                  height={18}
                />
                <h2 className="font-display font-extrabold text-sm">{heading}</h2>
              </div>
              <Dialog.Close className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </header>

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

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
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

              {messages.map((m) => (
                <Bubble key={m.id} message={m} />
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
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function Bubble({ message }: { message: UIMessage }) {
  const role = message.role;
  const text = message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
  if (!text) return null;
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
          <Markdown text={text} />
        ) : (
          <span className="whitespace-pre-wrap">{text}</span>
        )}
      </div>
    </div>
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

function buildSuggestions({
  persona,
  isMap,
  isTalent,
  isPlaybook,
}: {
  persona: Persona;
  isMap: boolean;
  isTalent: boolean;
  isPlaybook: boolean;
}): string[] {
  const out: string[] = [];

  if (isPlaybook) {
    if (persona.goal === "Find funding") {
      out.push("Which of these is best for a first non-dilutive grant?");
      out.push("Compare SBIR/STTR routes for someone at my stage.");
    }
    if (persona.communities.includes("Veteran")) {
      out.push("What veteran-specific programs should I prioritize?");
    }
    if (persona.communities.includes("Woman-owned")) {
      out.push("Which programs prioritize women-owned businesses?");
    }
    if (persona.region !== "Wasatch Front") {
      out.push(`Are there programs specifically for ${persona.region}?`);
    }
    out.push("Which of these resources is the easiest to start with?");
  } else if (isMap) {
    out.push("How does Utah's startup ecosystem compare to Denver or Boise?");
    out.push("Which sectors are growing fastest in Utah?");
    out.push("Where are the most-funded companies based — Lehi or SLC?");
  } else if (isTalent) {
    out.push("Which Utah companies are hiring software engineers right now?");
    out.push("How does Utah's talent pipeline differ from the Bay Area?");
    out.push("What benefits do Utah startups typically offer relocators?");
  } else {
    out.push("What makes Utah the best state to start a company?");
    out.push("How do I figure out which state programs apply to me?");
    out.push("How do I claim my company's listing?");
  }
  return out.slice(0, 4);
}
