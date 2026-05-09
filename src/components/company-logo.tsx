"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Company website (any format — `example.com`, `https://example.com`, `www.example.com/path`) */
  website: string | null;
  /** Company name — used for the initials fallback */
  name: string;
  /** Hex color for the initials fallback background */
  color?: string;
  /** Tailwind size classes (default `h-12 w-12`) */
  className?: string;
  /** If true, render as a square chip; otherwise a circle */
  square?: boolean;
  /** If true, never render initials fallback — return null instead. Useful for inline tiny markers. */
  noFallback?: boolean;
};

function domainOf(website: string | null): string | null {
  if (!website) return null;
  return (
    website
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .trim()
      .toLowerCase() || null
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Multi-source company logo:
 *   1. Clearbit Logo API
 *   2. Google Favicon (sz=128)
 *   3. Initials avatar (or null if `noFallback`)
 *
 * The tries cascade via `onError` — no extra requests if Clearbit hits.
 */
export function CompanyLogo({
  website,
  name,
  color = "#414042",
  className = "h-12 w-12",
  square = false,
  noFallback = false,
}: Props) {
  const [stage, setStage] = React.useState<"clearbit" | "google" | "initials">(
    "clearbit"
  );
  const domain = domainOf(website);

  // If no domain, skip straight to initials
  React.useEffect(() => {
    setStage(domain ? "clearbit" : "initials");
  }, [domain]);

  const radius = square ? "rounded-md" : "rounded-full";
  const baseClasses = cn(
    "shrink-0 overflow-hidden border border-border bg-background",
    radius,
    className
  );

  if (stage === "initials") {
    if (noFallback) return null;
    return (
      <div
        className={cn(
          baseClasses,
          "grid place-items-center text-white font-display font-extrabold"
        )}
        style={{ background: color }}
        aria-hidden
      >
        <span className="text-xs">{initials(name)}</span>
      </div>
    );
  }

  const url =
    stage === "clearbit"
      ? `https://logo.clearbit.com/${domain}`
      : `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      width={48}
      height={48}
      loading="lazy"
      className={cn(baseClasses, "object-contain bg-white")}
      onError={() => {
        if (stage === "clearbit") setStage("google");
        else if (stage === "google") setStage("initials");
      }}
    />
  );
}
