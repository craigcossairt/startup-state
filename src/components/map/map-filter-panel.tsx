"use client";

import * as React from "react";
import Link from "next/link";
import { Briefcase, ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import {
  ALL_REGIONS,
  ALL_REVENUES,
  ALL_SECTORS,
  ALL_STAGES,
  SECTOR_COLORS,
  SECTOR_LABEL,
  STAGE_LABEL,
  type RevenueEnum,
  type SectorEnum,
  type StageEnum,
  type Startup,
} from "@/lib/startup";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { CompanyLogo } from "@/components/company-logo";
import { SaveSearchButton } from "@/components/save-search";

export type MapFilterState = {
  sectors: Set<SectorEnum>;
  stages: Set<StageEnum>;
  regions: Set<NonNullable<Startup["region"]>>;
  revenues: Set<RevenueEnum>;
  hiringOnly: boolean;
};

export const EMPTY_FILTERS = (): MapFilterState => ({
  sectors: new Set(),
  stages: new Set(),
  regions: new Set(),
  revenues: new Set(),
  hiringOnly: false,
});

export type MapFilterPanelProps = {
  state: MapFilterState;
  onChange: (next: MapFilterState) => void;
  total: number;
  shown: number;
  startups: Startup[];
  filtered: Startup[];
  onSelectStartup: (id: string) => void;
};

export function MapFilterPanel({
  state,
  onChange,
  total,
  shown,
  startups,
  filtered,
  onSelectStartup,
}: MapFilterPanelProps) {
  const [query, setQuery] = React.useState("");
  const [filtersOpen, setFiltersOpen] = React.useState(true);

  const update = (next: Partial<MapFilterState>) =>
    onChange({ ...state, ...next });

  const activeCount =
    state.sectors.size +
    state.stages.size +
    state.regions.size +
    state.revenues.size +
    (state.hiringOnly ? 1 : 0);

  const searchMatches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return null; // null = no active search
    return startups
      .filter((s) =>
        [s.name, s.description, s.city, s.sector]
          .filter(Boolean)
          .some((v) => v!.toLowerCase().includes(q))
      )
      .slice(0, 50);
  }, [query, startups]);

  const visibleStartups = searchMatches ?? filtered;

  return (
    <div className="h-full flex flex-col">
      {/* HEADER — search + counts */}
      <header className="px-5 pt-5 pb-3 border-b border-border">
        <div className="relative mb-3">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="search"
            value={query}
            placeholder="Search company name, sector, or city…"
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background pl-8 pr-7 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-5 w-5 inline-flex items-center justify-center rounded-full text-foreground-muted hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-foreground-muted">
          <span>
            <span className="font-extrabold text-foreground tabular-nums">
              {visibleStartups.length}
            </span>{" "}
            of {total} startups
          </span>
          {searchMatches !== null && (
            <span className="text-primary font-semibold">· searching</span>
          )}
          <Link
            href="/startups/add"
            className="ml-auto inline-flex items-center gap-1 text-primary font-semibold hover:underline"
          >
            <Plus className="h-3 w-3" />
            Add
          </Link>
        </div>
      </header>

      {/* FILTER CHIPS — collapsible */}
      <div className="border-b border-border">
        <button
          onClick={() => setFiltersOpen((v) => !v)}
          className="w-full flex items-center gap-2 px-5 py-3 text-[10px] font-bold tracking-wider uppercase text-foreground-muted hover:text-foreground transition-colors"
          aria-expanded={filtersOpen}
        >
          <Filter className="h-3 w-3" />
          <span>Filter</span>
          {activeCount > 0 && (
            <span className="normal-case font-semibold text-primary text-[11px]">
              · {activeCount} active
            </span>
          )}
          <ChevronDown
            className={`ml-auto h-3.5 w-3.5 transition-transform ${
              filtersOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {filtersOpen && (
        <div className="px-5 pb-3 space-y-2.5">
          {activeCount > 0 && (
            <button
              onClick={() => onChange(EMPTY_FILTERS())}
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
            >
              <X className="h-3 w-3" />
              Clear all filters
            </button>
          )}

        <FilterRow label="Sector">
          {ALL_SECTORS.map((s) => (
            <ChipToggle
              key={s}
              active={state.sectors.has(s)}
              onClick={() => update({ sectors: toggle(state.sectors, s) })}
              dotColor={SECTOR_COLORS[s]}
            >
              {SECTOR_LABEL[s]}
            </ChipToggle>
          ))}
        </FilterRow>

        <FilterRow label="Stage">
          {ALL_STAGES.map((s) => (
            <ChipToggle
              key={s}
              active={state.stages.has(s)}
              onClick={() => update({ stages: toggle(state.stages, s) })}
            >
              {STAGE_LABEL[s]}
            </ChipToggle>
          ))}
        </FilterRow>

        <FilterRow label="Region">
          {ALL_REGIONS.map((r) => (
            <ChipToggle
              key={r}
              active={state.regions.has(r)}
              onClick={() => update({ regions: toggle(state.regions, r) })}
            >
              {r}
            </ChipToggle>
          ))}
        </FilterRow>

        <FilterRow label="Revenue">
          {ALL_REVENUES.map((r) => (
            <ChipToggle
              key={r}
              active={state.revenues.has(r)}
              onClick={() => update({ revenues: toggle(state.revenues, r) })}
            >
              {r}
            </ChipToggle>
          ))}
        </FilterRow>

        <button
          onClick={() => update({ hiringOnly: !state.hiringOnly })}
          className={cn(
            "inline-flex items-center gap-1.5 h-7 rounded-full px-3 text-[11px] font-semibold transition-colors border",
            state.hiringOnly
              ? "bg-primary text-white border-primary"
              : "bg-background border-border text-foreground-muted hover:text-foreground hover:border-primary/40"
          )}
        >
          <Briefcase className="h-3 w-3" />
          Currently hiring only
        </button>
        </div>
        )}
      </div>

      {/* SAVED-SEARCH CTA */}
      <div className="px-5 py-3 border-b border-border">
        <SaveSearchButton
          scope="map"
          variant="inline"
          defaultLabel={describeMapFilter(state)}
          filter={{
            sectors: Array.from(state.sectors),
            stages: Array.from(state.stages),
            regions: Array.from(state.regions),
            revenues: Array.from(state.revenues),
            hiringOnly: state.hiringOnly,
          }}
          triggerClassName="inline-flex items-center gap-1.5 h-9 w-full justify-center rounded-md text-xs font-semibold bg-accent-soft/30 text-foreground hover:bg-accent-soft/60 transition-colors"
        />
      </div>

      {/* RESULT LIST */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {visibleStartups.length === 0 ? (
          <p className="px-3 py-6 text-sm text-foreground-muted text-center">
            No startups match.
          </p>
        ) : (
          <ul className="space-y-1">
            {visibleStartups.slice(0, 50).map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => onSelectStartup(s.id)}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-background-alt transition-colors"
                >
                  <CompanyLogo
                    website={s.website}
                    name={s.name}
                    color={SECTOR_COLORS[s.sector]}
                    className="h-7 w-7"
                    square
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate text-foreground">
                      {s.name}
                    </p>
                    <p className="text-[11px] text-foreground-muted truncate">
                      {SECTOR_LABEL[s.sector]} · {s.city ?? "—"}
                    </p>
                  </div>
                  {s.is_hiring && (
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider text-primary shrink-0"
                      title="Hiring"
                    >
                      Hiring
                    </span>
                  )}
                </button>
              </li>
            ))}
            {visibleStartups.length > 50 && (
              <li className="px-3 py-2 text-[11px] text-foreground-muted text-center">
                Showing first 50 of {visibleStartups.length}. Use filters or
                search to narrow.
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

function FilterRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold tracking-wider uppercase text-foreground-muted">
        {label}
      </p>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

function ChipToggle({
  active,
  onClick,
  dotColor,
  children,
}: {
  active: boolean;
  onClick: () => void;
  dotColor?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 h-7 rounded-full px-2.5 text-[11px] font-semibold transition-colors border",
        active
          ? "bg-foreground text-background border-foreground"
          : "bg-background border-border text-foreground hover:border-primary/40"
      )}
    >
      {dotColor && (
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: dotColor }}
        />
      )}
      {children}
    </button>
  );
}

// re-export for the legacy Checkbox primitive — keeps the import warning down
void Checkbox;

function toggle<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function describeMapFilter(state: MapFilterState): string {
  const bits: string[] = [];
  if (state.sectors.size) bits.push(Array.from(state.sectors).join(", "));
  if (state.stages.size) bits.push(`${Array.from(state.stages).join("/")} stage`);
  if (state.regions.size) bits.push(Array.from(state.regions).join(", "));
  if (state.revenues.size) bits.push(`revenue ${Array.from(state.revenues).join(", ")}`);
  if (state.hiringOnly) bits.push("hiring");
  return bits.length ? `Map: ${bits.join(" · ")}` : "Map: all Utah startups";
}
