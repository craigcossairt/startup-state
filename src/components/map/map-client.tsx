"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Nav } from "@/components/nav";
import { MapFilterPanel, EMPTY_FILTERS, type MapFilterState } from "./map-filter-panel";
import { StartupDetailPanel } from "./startup-detail-panel";
import {
  ALL_REGIONS,
  ALL_REVENUES,
  ALL_SECTORS,
  ALL_STAGES,
  type Startup,
  type SectorEnum,
  type StageEnum,
  type RevenueEnum,
} from "@/lib/startup";

// Mapbox needs window — defer to client-only
const UtahMap = dynamic(() => import("./utah-map").then((m) => m.UtahMap), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full grid place-items-center bg-midnight text-white/60 text-sm">
      Loading map…
    </div>
  ),
});

export type StartupPhotos = Record<
  string,
  { url: string; caption: string | null }[]
>;

export type StartupJobs = Record<
  string,
  { title: string; link: string | null }[]
>;

type Props = {
  startups: Startup[];
  photosByStartup: StartupPhotos;
  jobsByStartup: StartupJobs;
};

export function MapClient({ startups, photosByStartup, jobsByStartup }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = React.useMemo(
    () => paramsToFilters(searchParams),
    [searchParams]
  );

  const setFilters = React.useCallback(
    (next: MapFilterState) => {
      const sp = filtersToParams(next, searchParams);
      router.replace(`/startups?${sp.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const filtered = React.useMemo(
    () => applyFilters(startups, filters),
    [startups, filters]
  );

  const selectedId = searchParams.get("startup");
  const selected = React.useMemo(
    () => startups.find((s) => s.id === selectedId) ?? null,
    [startups, selectedId]
  );

  const select = React.useCallback(
    (id: string | null) => {
      const sp = new URLSearchParams(searchParams);
      if (id) sp.set("startup", id);
      else sp.delete("startup");
      router.replace(`/startups?${sp.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const isEmbed = searchParams.get("embed") === "1";

  // Mobile sheet state — only relevant below sm
  const [mobilePanelOpen, setMobilePanelOpen] = React.useState(false);

  // When a startup gets selected, auto-open the panel on mobile
  React.useEffect(() => {
    if (selected) setMobilePanelOpen(true);
  }, [selected]);

  return (
    <>
      {!isEmbed && <Nav />}
      <div
        className="grid grid-cols-1 sm:grid-cols-[22rem_1fr] lg:grid-cols-[26rem_1fr]"
        style={{ height: isEmbed ? "100vh" : "calc(100vh - 3.5rem)" }}
      >
        {/* LEFT panel — persistent on sm+, collapsible sheet on mobile */}
        <aside
          className={
            "relative bg-background border-r border-border flex flex-col overflow-hidden " +
            "fixed inset-x-0 bottom-0 top-14 z-30 sm:static sm:top-auto sm:inset-x-auto sm:z-auto " +
            (mobilePanelOpen ? "" : "hidden sm:flex")
          }
        >
          {selected ? (
            <StartupDetailPanel
              startup={selected}
              photos={photosByStartup[selected.id] ?? []}
              jobs={jobsByStartup[selected.id] ?? []}
              onBack={() => {
                select(null);
                setMobilePanelOpen(false);
              }}
            />
          ) : (
            <MapFilterPanel
              state={filters}
              onChange={setFilters}
              total={startups.length}
              shown={filtered.length}
              startups={startups}
              filtered={filtered}
              onSelectStartup={(id) => {
                select(id);
                setMobilePanelOpen(true);
              }}
            />
          )}
        </aside>

        {/* MAP fills remaining width */}
        <div className="relative h-full">
          <UtahMap startups={filtered} selectedId={selectedId} onSelect={select} />

          {/* Mobile FAB to open the panel */}
          {!mobilePanelOpen && (
            <button
              onClick={() => setMobilePanelOpen(true)}
              className="sm:hidden fixed left-4 bottom-4 z-30 inline-flex items-center gap-1.5 h-10 rounded-full bg-midnight text-white px-4 text-xs font-semibold shadow-lg"
            >
              {selected ? `${selected.name}` : `${filtered.length} startups`}
              {" · "}
              {selected ? "Details" : "Filters"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------- URL <-> filter state ---------- */
function paramsToFilters(sp: URLSearchParams): MapFilterState {
  const f = EMPTY_FILTERS();
  for (const v of sp.getAll("sector")) {
    if ((ALL_SECTORS as readonly string[]).includes(v)) f.sectors.add(v as SectorEnum);
  }
  for (const v of sp.getAll("stage")) {
    if ((ALL_STAGES as readonly string[]).includes(v)) f.stages.add(v as StageEnum);
  }
  for (const v of sp.getAll("region")) {
    if ((ALL_REGIONS as readonly string[]).includes(v)) f.regions.add(v as Startup["region"] & string);
  }
  for (const v of sp.getAll("revenue")) {
    if ((ALL_REVENUES as readonly string[]).includes(v)) f.revenues.add(v as RevenueEnum);
  }
  if (sp.get("hiring") === "true") f.hiringOnly = true;
  return f;
}

function filtersToParams(f: MapFilterState, prev: URLSearchParams): URLSearchParams {
  const sp = new URLSearchParams();
  const startup = prev.get("startup");
  if (startup) sp.set("startup", startup);
  for (const v of f.sectors) sp.append("sector", v);
  for (const v of f.stages) sp.append("stage", v);
  for (const v of f.regions) sp.append("region", v);
  for (const v of f.revenues) sp.append("revenue", v);
  if (f.hiringOnly) sp.set("hiring", "true");
  return sp;
}

function applyFilters(list: Startup[], f: MapFilterState): Startup[] {
  return list.filter((s) => {
    if (f.sectors.size > 0 && !f.sectors.has(s.sector)) return false;
    if (f.stages.size > 0 && (!s.stage || !f.stages.has(s.stage))) return false;
    if (f.regions.size > 0 && (!s.region || !f.regions.has(s.region))) return false;
    if (f.revenues.size > 0 && !f.revenues.has(s.revenue_bucket)) return false;
    if (f.hiringOnly && !s.is_hiring) return false;
    return true;
  });
}
