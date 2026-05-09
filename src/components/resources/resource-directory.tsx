"use client";

/**
 * <ResourceDirectory> — the /resources page body.
 *
 * Filterable, persona-sorted directory of all GOEO programs.
 *
 * - Persona is read from the global URL/localStorage state via
 *   useGlobalPersona, same as the rest of the site. We DO NOT collect
 *   persona on this page; the bar at the top already does.
 * - Resources are scored by matchResources() so a Wasatch Front user
 *   sees their best matches first; topic / community / search filters
 *   layer on top of the scored order.
 * - Region filter (in the URL via the bar) is treated strictly: a
 *   resource tagged to 1-8 specific counties that DON'T overlap with
 *   the user's region is hidden. >8 county tags or 0 tags are kept
 *   (statewide). This prevents Cedar City BIC from surfacing for SLC.
 */
import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ChevronDown,
  ExternalLink,
  Mail,
  Search,
  X as XIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useGlobalPersona } from "@/lib/use-global-persona";
import {
  matchResources,
  type Resource,
  type ScoredResource,
  type Reason,
} from "@/lib/matching";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PersonaQuickPickDropdown } from "@/components/resources/persona-quick-pick";

type Props = {
  resources: Resource[];
};

const REGION_TO_COUNTIES: Record<string, string[]> = {
  "Wasatch Front": ["Salt Lake", "Utah", "Davis", "Weber", "Tooele"],
  "Northern Utah": ["Cache", "Box Elder", "Rich", "Morgan"],
  "Southern Utah": ["Washington", "Iron", "Beaver", "Garfield", "Kane"],
  Rural: [
    "Daggett", "Duchesne", "Uintah", "Sanpete", "Sevier", "Juab", "Millard",
    "Carbon", "Emery", "Grand", "San Juan", "Wayne", "Piute", "Summit", "Wasatch",
  ],
};

export function ResourceDirectory({ resources }: Props) {
  const sp = useSearchParams();
  const persona = useGlobalPersona(sp);
  const hasPersona = sp.has("stage");

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const [search, setSearch] = React.useState("");
  const [topicFilter, setTopicFilter] = React.useState<string | null>(null);
  const [communityFilter, setCommunityFilter] = React.useState<string | null>(null);
  const [limit, setLimit] = React.useState(24);

  const allTopics = React.useMemo(() => {
    const s = new Set<string>();
    for (const r of resources) for (const t of r.topics ?? []) s.add(t);
    return [...s].sort();
  }, [resources]);
  const allCommunities = React.useMemo(() => {
    const s = new Set<string>();
    for (const r of resources)
      for (const c of r.communities ?? []) if (c !== "Any") s.add(c);
    return [...s].sort();
  }, [resources]);

  // Region-aware pre-filter: a regionally-tagged resource (1-8 counties)
  // is hidden if no county overlaps with the user's region. Resources
  // with 0 or >8 location tags are treated as statewide.
  const regionFiltered = React.useMemo(() => {
    if (!hasPersona) return resources;
    const personaCounties = new Set(REGION_TO_COUNTIES[persona.region] ?? []);
    return resources.filter((r) => {
      const locs = r.locations ?? [];
      if (locs.length === 0 || locs.length > 8) return true;
      return locs.some((c) => personaCounties.has(c));
    });
  }, [resources, persona.region, hasPersona]);

  const scored = React.useMemo(
    () => matchResources(persona, regionFiltered),
    [persona, regionFiltered]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return scored.filter((s) => {
      if (topicFilter && !(s.resource.topics ?? []).includes(topicFilter)) return false;
      if (communityFilter && !(s.resource.communities ?? []).includes(communityFilter)) return false;
      if (q) {
        const hay = `${s.resource.title} ${s.resource.description ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scored, search, topicFilter, communityFilter]);

  React.useEffect(() => setLimit(24), [search, topicFilter, communityFilter, persona.region]);

  const visible = filtered.slice(0, limit);
  const more = filtered.length - limit;

  return (
    <section className="bg-background border-b border-border">
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        {/* Search + filter row */}
        <div className="flex flex-wrap gap-3 items-center mb-6">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search programs by name or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 rounded-md border border-border bg-background pl-9 pr-9 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            />
            {search ? (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 grid place-items-center rounded hover:bg-background-alt"
              >
                <XIcon className="h-3 w-3" />
              </button>
            ) : null}
          </div>
          <FilterDropdown
            label="Topic"
            value={topicFilter}
            onChange={setTopicFilter}
            options={allTopics}
          />
          <FilterDropdown
            label="Community"
            value={communityFilter}
            onChange={setCommunityFilter}
            options={allCommunities}
          />
        </div>

        <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
          <p className="text-xs text-foreground-muted">
            {hasPersona ? (
              <>
                <span className="font-semibold text-foreground">{visible.length}</span>{" "}
                of {filtered.length} program{filtered.length === 1 ? "" : "s"} —
                sorted for {persona.stage.toLowerCase()}-stage{" "}
                {persona.sector.toLowerCase()} founders in {persona.region}.
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">{visible.length}</span>{" "}
                of {filtered.length} programs — set your persona above to sort by relevance.
              </>
            )}
          </p>
          <PersonaQuickPickDropdown />
        </div>

        {/* Cards */}
        {visible.length === 0 ? (
          <p className="text-sm text-foreground-muted py-8">
            No programs match these filters. Try clearing your search or widening the filters.
          </p>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* During hydration, render plain <li>s with stable order
                to avoid motion-induced mismatch. After mount, swap to
                animated AnimatePresence so persona changes can stagger. */}
            {mounted ? (
              <AnimatePresence initial={false}>
                {visible.map((s, idx) => (
                  <motion.li
                    key={s.resource.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: idx * 0.015 } }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.2, 0.6, 0.2, 1] }}
                  >
                    <Card scored={s} hasPersona={hasPersona} />
                  </motion.li>
                ))}
              </AnimatePresence>
            ) : (
              visible.map((s) => (
                <li key={s.resource.id}>
                  <Card scored={s} hasPersona={hasPersona} />
                </li>
              ))
            )}
          </ul>
        )}

        {more > 0 ? (
          <button
            onClick={() => setLimit((l) => l + 24)}
            className="mt-6 text-sm font-semibold text-primary hover:underline"
          >
            Show {Math.min(24, more)} more →
          </button>
        ) : null}
      </div>
    </section>
  );
}

function FilterDropdown({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  options: string[];
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn(
          "inline-flex items-center justify-between gap-2 h-10 rounded-md border bg-background pl-3 pr-2 text-sm transition-colors min-w-[160px]",
          "focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2",
          value
            ? "border-primary text-foreground"
            : "border-border text-foreground-muted hover:text-foreground"
        )}
      >
        <span className="truncate">
          <span className="text-foreground-muted">{label}:</span>{" "}
          <span className="text-foreground font-medium">
            {value ?? "All"}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-foreground-muted shrink-0" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-40 w-64 max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-background shadow-lg p-1.5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <button
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className={cn(
              "w-full text-left rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors flex items-center justify-between",
              !value ? "bg-accent-soft/30 text-foreground" : "hover:bg-background-alt text-foreground"
            )}
          >
            <span>All</span>
            {!value ? <Check className="h-3.5 w-3.5 text-primary" /> : null}
          </button>
          <div className="border-t border-border my-1" />
          {options.map((o) => (
            <button
              key={o}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
              className={cn(
                "w-full text-left rounded-lg px-2.5 py-1.5 text-sm transition-colors flex items-center justify-between",
                value === o
                  ? "bg-accent-soft/30 text-foreground font-semibold"
                  : "hover:bg-background-alt text-foreground"
              )}
            >
              <span className="truncate">{o}</span>
              {value === o ? (
                <Check className="h-3.5 w-3.5 text-primary shrink-0" />
              ) : null}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Card({
  scored,
  hasPersona,
}: {
  scored: ScoredResource;
  hasPersona: boolean;
}) {
  const r = scored.resource;
  const desc = r.description?.replace(/^"+|"+$/g, "").slice(0, 220);
  return (
    <article className="group h-full rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-md flex flex-col">
      <header className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display font-bold text-base leading-snug">
          {r.title}
        </h3>
        {/* Match-score badge — hidden per Round 13.5 feedback (visual
            implied false precision when programs scored similarly).
            Kept for restore in case we want to bring it back. */}
        {/* {hasPersona && scored.score > 0 ? (
          <span
            className="shrink-0 mt-0.5 inline-flex items-center justify-center min-w-[1.75rem] h-7 px-1.5 rounded-full bg-accent-soft text-midnight text-[10px] font-extrabold tabular-nums"
            title={`Match score: ${scored.score.toFixed(1)}`}
          >
            {Math.min(99, Math.round(scored.score * 10))}
          </span>
        ) : null} */}
      </header>

      {desc ? (
        <p className="text-sm text-foreground-muted leading-relaxed line-clamp-3 mb-3">
          {desc}
          {r.description && r.description.length > 220 ? "…" : ""}
        </p>
      ) : null}

      {scored.reasons.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {scored.reasons.slice(0, 3).map((reason, i) => (
            <ReasonChip key={i} reason={reason} />
          ))}
        </div>
      ) : null}

      {/* NOT a <footer> element — that selector is reserved for the
          single site footer the FAB anchors to. Using <footer> here
          made document.querySelector("footer") return a card mid-page
          and the FAB sat halfway up the viewport on /resources. */}
      <div className="mt-auto pt-2 flex items-center gap-3 text-xs">
        {r.link ? (
          <a
            href={r.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
          >
            <ExternalLink className="h-3 w-3" />
            Visit
          </a>
        ) : null}
        {r.email ? (
          <a
            href={`mailto:${r.email}`}
            className="inline-flex items-center gap-1 text-foreground-muted hover:text-foreground"
          >
            <Mail className="h-3 w-3" />
            <span className="truncate max-w-[140px]">{r.email}</span>
          </a>
        ) : null}
      </div>
    </article>
  );
}

function ReasonChip({ reason }: { reason: Reason }) {
  const styles =
    {
      goal: "border-primary/30 bg-accent-soft/40 text-midnight",
      community: "border-purple-500/30 bg-purple-50 text-purple-700",
      industry: "border-blue-500/30 bg-blue-50 text-blue-700",
      stage: "border-orange-500/30 bg-orange-50 text-orange-700",
      any: "border-border bg-background-alt text-foreground-muted",
    }[reason.kind] ?? "border-border bg-background-alt text-foreground-muted";
  return (
    <Badge
      variant="outline"
      className={`text-[10px] font-semibold rounded-full ${styles}`}
    >
      {reason.label}
    </Badge>
  );
}
