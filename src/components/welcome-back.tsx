"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import {
  DEMO_PERSONAS,
  personaToParams,
  type Persona,
} from "@/lib/persona";

type Saved = {
  persona: Persona;
  demoId: string | null;
  updatedAt: string;
};

/**
 * Welcome back — reads localStorage for a previously-used persona and
 * shows a small banner above the hero offering to resume.
 */
export function WelcomeBack() {
  const [saved, setSaved] = React.useState<Saved | null>(null);
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem("startup-state:last-persona");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Saved;
      // Sanity check: only show if it has a real shape
      if (parsed?.persona?.stage) {
        setSaved(parsed);
      }
    } catch {
      /* malformed localStorage */
    }
  }, []);

  if (!saved || dismissed) return null;

  const demo = saved.demoId
    ? DEMO_PERSONAS.find((d) => d.id === saved.demoId)
    : undefined;

  const sp = personaToParams(saved.persona);
  if (saved.demoId) sp.set("demo", saved.demoId);
  const href = `/navigator?${sp.toString()}`;

  const label = demo
    ? `Continue as ${demo.name}`
    : `Continue as ${saved.persona.stage.toLowerCase()}-stage founder`;

  // Format the updatedAt distance loosely
  const ago = relativeTime(new Date(saved.updatedAt));

  return (
    <div className="relative z-20 border-b border-white/10 bg-bright-green/15 backdrop-blur">
      <div className="mx-auto max-w-[1200px] px-6 h-12 flex items-center gap-3 text-xs">
        <span className="hidden sm:inline-flex items-center justify-center h-5 w-5 rounded-full bg-bright-green/30 text-bright-green text-[10px] font-extrabold">
          ↻
        </span>
        <span className="text-white/85">
          Welcome back. We saved your last view {ago}.
        </span>
        <Link
          href={href}
          className="ml-auto inline-flex items-center gap-1 font-semibold text-bright-green hover:underline"
        >
          {label}
          <ArrowRight className="h-3 w-3" />
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className="h-6 w-6 inline-flex items-center justify-center rounded text-white/60 hover:text-white hover:bg-white/10"
          aria-label="Dismiss"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function relativeTime(d: Date): string {
  const ms = Date.now() - d.getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const days = Math.round(h / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
