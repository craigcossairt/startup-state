"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Sparkles } from "lucide-react";
import { DEMO_PERSONAS, type Persona, type DemoPersona } from "@/lib/persona";
import { cn } from "@/lib/utils";

type Props = {
  /** Called when a demo persona is picked. Pass undefined to clear. */
  onPick: (p: Persona | undefined, demo?: DemoPersona) => void;
  /** Optional id of the currently-active demo persona. */
  activeId?: string;
};

export function PersonaSwitcher({ onPick, activeId }: Props) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={cn(
          "ml-1 sm:ml-2 inline-flex items-center gap-1.5 h-8 sm:h-9 rounded-full border px-2.5 sm:px-3 text-xs font-semibold transition-colors",
          activeId
            ? "border-primary bg-accent-soft/30 text-foreground"
            : "border-border bg-background-alt text-foreground-muted hover:text-foreground"
        )}
        aria-label="Switch demo persona"
      >
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="hidden sm:inline">Demo as</span>
        <span className="text-foreground">
          {activeId
            ? DEMO_PERSONAS.find((p) => p.id === activeId)?.name
            : "yourself"}
        </span>
        <span className="text-foreground-muted">▾</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className={cn(
            "z-40 w-80 rounded-xl border border-border bg-background shadow-lg p-2",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          )}
        >
          <div className="px-2 pt-2 pb-1">
            <p className="eyebrow !mb-0">Bounty test personas</p>
            <p className="text-xs text-foreground-muted mt-1 leading-snug">
              The state defined six founder profiles. Switch between them to see
              the Navigator surface meaningfully different resources.
            </p>
          </div>

          <div className="mt-2 space-y-0.5">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onPick(p.persona, p);
                  setOpen(false);
                }}
                className={cn(
                  "w-full text-left px-3 py-2.5 rounded-lg transition-colors",
                  "hover:bg-background-alt",
                  activeId === p.id && "bg-accent-soft/30"
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display font-bold text-sm">
                    {p.name}
                  </span>
                  <span className="text-[10px] text-foreground-muted">
                    {p.age} · {p.city}
                  </span>
                </div>
                <p className="text-xs text-foreground-muted mt-0.5 leading-snug">
                  {p.oneLiner}
                </p>
              </button>
            ))}
          </div>

          <div className="border-t border-border mt-2 pt-2 px-2 pb-1">
            <button
              onClick={() => {
                onPick(undefined);
                setOpen(false);
              }}
              className="text-xs text-foreground-muted hover:text-foreground"
            >
              Clear · fill the form myself →
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
