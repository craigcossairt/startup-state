"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import Link from "next/link";
import { Briefcase, ChevronDown, Filter, Plus, X } from "lucide-react";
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
import { MapSearch } from "./map-search";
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

export type MapFiltersProps = {
  state: MapFilterState;
  onChange: (next: MapFilterState) => void;
  total: number;
  shown: number;
  startups: Startup[];
  onSelectStartup: (id: string) => void;
};

export function MapFilters({
  state,
  onChange,
  total,
  shown,
  startups,
  onSelectStartup,
}: MapFiltersProps) {
  const activeCount =
    state.sectors.size +
    state.stages.size +
    state.regions.size +
    state.revenues.size +
    (state.hiringOnly ? 1 : 0);

  const update = (next: Partial<MapFilterState>) =>
    onChange({ ...state, ...next });

  return (
    <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-b border-white/10 bg-midnight/95 backdrop-blur text-foreground-on-dark">
      <span className="eyebrow !text-white/60 !mb-0 mr-2 hidden sm:inline">
        Filter
      </span>

      <FilterPopover
        label="Sector"
        active={state.sectors.size > 0}
        count={state.sectors.size}
      >
        {ALL_SECTORS.map((s) => (
          <CheckRow
            key={s}
            checked={state.sectors.has(s)}
            onToggle={() => update({ sectors: toggle(state.sectors, s) })}
            label={
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: SECTOR_COLORS[s] }}
                />
                {SECTOR_LABEL[s]}
              </span>
            }
          />
        ))}
      </FilterPopover>

      <FilterPopover
        label="Stage"
        active={state.stages.size > 0}
        count={state.stages.size}
      >
        {ALL_STAGES.map((s) => (
          <CheckRow
            key={s}
            checked={state.stages.has(s)}
            onToggle={() => update({ stages: toggle(state.stages, s) })}
            label={STAGE_LABEL[s]}
          />
        ))}
      </FilterPopover>

      <FilterPopover
        label="Region"
        active={state.regions.size > 0}
        count={state.regions.size}
      >
        {ALL_REGIONS.map((r) => (
          <CheckRow
            key={r}
            checked={state.regions.has(r)}
            onToggle={() => update({ regions: toggle(state.regions, r) })}
            label={r}
          />
        ))}
      </FilterPopover>

      <FilterPopover
        label="Revenue"
        active={state.revenues.size > 0}
        count={state.revenues.size}
      >
        {ALL_REVENUES.map((r) => (
          <CheckRow
            key={r}
            checked={state.revenues.has(r)}
            onToggle={() => update({ revenues: toggle(state.revenues, r) })}
            label={r}
          />
        ))}
      </FilterPopover>

      <button
        onClick={() => update({ hiringOnly: !state.hiringOnly })}
        className={cn(
          "inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold transition-colors",
          state.hiringOnly
            ? "bg-primary text-white"
            : "bg-white/10 hover:bg-white/15 text-white/80"
        )}
      >
        <Briefcase className="h-3 w-3" />
        Hiring
      </button>

      {activeCount > 0 && (
        <button
          onClick={() => onChange(EMPTY_FILTERS())}
          className="inline-flex items-center gap-1 h-8 rounded-full px-3 text-xs text-white/60 hover:text-white"
        >
          <X className="h-3 w-3" />
          Clear ({activeCount})
        </button>
      )}

      <div className="ml-auto flex items-center gap-2.5 flex-wrap">
        <MapSearch startups={startups} onSelect={onSelectStartup} />
        <SaveSearchButton
          scope="map"
          variant="chip"
          defaultLabel={describeMapFilter(state)}
          filter={{
            sectors: Array.from(state.sectors),
            stages: Array.from(state.stages),
            regions: Array.from(state.regions),
            revenues: Array.from(state.revenues),
            hiringOnly: state.hiringOnly,
          }}
        />
        <Link
          href="/map/add"
          className="inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold bg-bright-green/20 text-bright-green hover:bg-bright-green/30 transition-colors"
        >
          <Plus className="h-3 w-3" />
          Add your startup
        </Link>
        <div className="text-xs tabular-nums text-white/70 hidden lg:block">
          <span className="font-semibold text-white">{shown}</span> of {total}
        </div>
      </div>
    </div>
  );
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

function FilterPopover({
  label,
  active,
  count,
  children,
}: {
  label: string;
  active: boolean;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold transition-colors",
          active
            ? "bg-primary text-white"
            : "bg-white/10 hover:bg-white/15 text-white/80"
        )}
      >
        <Filter className="h-3 w-3" />
        {label}
        {active && (
          <span className="rounded-full bg-white/20 px-1.5 text-[10px]">
            {count}
          </span>
        )}
        <ChevronDown className="h-3 w-3 opacity-70" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-56 rounded-xl border border-border bg-background text-foreground shadow-lg p-2 max-h-72 overflow-y-auto"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function CheckRow({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-background-alt cursor-pointer transition-colors">
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <span className="text-sm">{label}</span>
    </label>
  );
}

function toggle<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

