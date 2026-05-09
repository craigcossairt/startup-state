"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, X } from "lucide-react";
import {
  ALL_REGIONS,
  ALL_SECTORS,
  SECTOR_COLORS,
  SECTOR_LABEL,
  type SectorEnum,
} from "@/lib/startup";
import { cn } from "@/lib/utils";
import { SaveSearchButton } from "@/components/save-search";

type Props = {
  activeSectors: SectorEnum[];
  activeRegions: string[];
  shown: number;
  total: number;
};

export function TalentFilters({ activeSectors, activeRegions, shown, total }: Props) {
  const router = useRouter();
  const sp = useSearchParams();

  const toggle = (key: "sector" | "region", value: string) => {
    const next = new URLSearchParams(sp);
    const all = next.getAll(key);
    next.delete(key);
    if (all.includes(value)) {
      for (const v of all) if (v !== value) next.append(key, v);
    } else {
      for (const v of all) next.append(key, v);
      next.append(key, value);
    }
    router.replace(`/careers?${next.toString()}`, { scroll: false });
  };

  const clearAll = () => router.replace("/careers", { scroll: false });

  const activeCount = activeSectors.length + activeRegions.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-foreground-muted">
        <Filter className="h-3 w-3" />
        <span>Filter</span>
        <SaveSearchButton
          scope="talent"
          defaultLabel={describeTalentFilter(activeSectors, activeRegions)}
          filter={{ sectors: activeSectors, regions: activeRegions }}
        />
        <span className="ml-auto tabular-nums">
          <span className="font-semibold text-foreground">{shown}</span> of {total} companies
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ALL_SECTORS.map((s) => {
          const active = activeSectors.includes(s);
          return (
            <button
              key={s}
              onClick={() => toggle("sector", s)}
              className={cn(
                "inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold transition-colors border",
                active
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-foreground border-border hover:border-primary/40"
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: SECTOR_COLORS[s] }}
              />
              {SECTOR_LABEL[s]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ALL_REGIONS.map((r) => {
          const active = activeRegions.includes(r);
          return (
            <button
              key={r}
              onClick={() => toggle("region", r)}
              className={cn(
                "inline-flex items-center h-7 rounded-full px-3 text-xs font-semibold transition-colors border",
                active
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-foreground-muted border-border hover:text-foreground"
              )}
            >
              {r}
            </button>
          );
        })}
        {activeCount > 0 && (
          <button
            onClick={clearAll}
            className="inline-flex items-center gap-1 h-7 rounded-full px-3 text-xs text-foreground-muted hover:text-foreground"
          >
            <X className="h-3 w-3" />
            Clear ({activeCount})
          </button>
        )}
      </div>
    </div>
  );
}

function describeTalentFilter(sectors: string[], regions: string[]): string {
  const bits: string[] = [];
  if (sectors.length) bits.push(sectors.join(", "));
  if (regions.length) bits.push(regions.join(", "));
  return bits.length ? `Hiring: ${bits.join(" · ")}` : "Hiring: any Utah company";
}
