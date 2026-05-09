"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import type { Startup } from "@/lib/startup";
import { CompanyLogo } from "@/components/company-logo";
import { SECTOR_COLORS } from "@/lib/startup";
import { cn } from "@/lib/utils";

type Props = {
  startups: Startup[];
  onSelect: (id: string) => void;
};

export function MapSearch({ startups, onSelect }: Props) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [pos, setPos] = React.useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropdownRef = React.useRef<HTMLUListElement>(null);

  // Reposition the portal-rendered dropdown to track the input
  const reposition = React.useCallback(() => {
    if (!inputRef.current) return;
    const r = inputRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 6, left: r.left, width: r.width });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    reposition();
    const onScrollOrResize = () => reposition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, reposition]);

  React.useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [] as Startup[];
    return startups
      .filter((s) =>
        [s.name, s.description, s.city, s.sector]
          .filter(Boolean)
          .some((v) => v!.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [query, startups]);

  const choose = (s: Startup) => {
    onSelect(s.id);
    setQuery("");
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full sm:w-72">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Search Lehi B2B, Logan…"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!matches.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(matches.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(matches[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="h-8 w-full rounded-full bg-white/10 border border-white/15 text-white placeholder:text-white/50 pl-8 pr-7 text-xs font-medium focus-visible:outline-2 focus-visible:outline-bright-green focus-visible:outline-offset-1"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("");
              setActive(0);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 inline-flex items-center justify-center rounded-full text-white/60 hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {open &&
        matches.length > 0 &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <ul
            ref={dropdownRef}
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: pos.width,
            }}
            className="z-[1000] max-h-80 overflow-y-auto rounded-xl border border-border bg-background shadow-2xl ring-1 ring-black/5"
          >
            {matches.map((s, i) => (
              <li key={s.id}>
                <button
                  onClick={() => choose(s)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "w-full text-left flex items-center gap-2.5 px-3 py-2 transition-colors",
                    i === active ? "bg-background-alt" : "hover:bg-background-alt"
                  )}
                >
                  <CompanyLogo
                    website={s.website}
                    name={s.name}
                    color={SECTOR_COLORS[s.sector]}
                    className="h-7 w-7"
                    square
                    noFallback={false}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate text-foreground">
                      {s.name}
                    </p>
                    <p className="text-[11px] text-foreground-muted truncate">
                      {s.sector} · {s.city ?? "—"}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>,
          document.body
        )}
    </div>
  );
}
