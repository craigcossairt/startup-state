"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BellPlus, CheckCircle2, Loader2, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Scope = "navigator" | "map" | "talent";

type Props = {
  scope: Scope;
  /** Label is auto-generated from the current filter state — show in the modal so the user knows what they're saving. */
  defaultLabel: string;
  /** The exact filter state you want stored — gets serialized into a JSON column. */
  filter: Record<string, unknown>;
  /** Optional className override for the trigger button. */
  triggerClassName?: string;
  /** Optional trigger style — "chip" matches the dark filter bar, "inline" matches lighter UI. */
  variant?: "chip" | "inline";
};

const SCOPE_COPY: Record<
  Scope,
  { headline: string; helper: string; deliverable: string }
> = {
  navigator: {
    headline: "Email me new programs that match this profile",
    helper:
      "We'll watch for newly-added GOED resources and send a weekly digest of any that match.",
    deliverable: "matching state programs",
  },
  map: {
    headline: "Email me when new startups match these filters",
    helper:
      "Investor-friendly. Get a weekly digest when companies matching these criteria are added or claim their listing.",
    deliverable: "matching Utah startups",
  },
  talent: {
    headline: "Email me when new companies start hiring",
    helper:
      "Talent-friendly. Get a weekly digest when companies matching these filters open new roles.",
    deliverable: "newly-hiring companies",
  },
};

export function SaveSearchButton({
  scope,
  defaultLabel,
  filter,
  triggerClassName,
  variant = "inline",
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [label, setLabel] = React.useState(defaultLabel);
  const [cadence, setCadence] = React.useState<"daily" | "weekly">("weekly");
  const [status, setStatus] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setLabel(defaultLabel);
  }, [defaultLabel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("saving");
    try {
      const res = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope,
          email,
          label,
          filter_json: filter,
          cadence,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Save failed");
        setStatus("error");
        return;
      }
      setStatus("saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setStatus("error");
    }
  };

  const copy = SCOPE_COPY[scope];

  const triggerCls =
    variant === "chip"
      ? "inline-flex items-center gap-1.5 h-8 rounded-full px-3 text-xs font-semibold bg-bright-green/20 text-bright-green hover:bg-bright-green/30 transition-colors"
      : "inline-flex items-center gap-1.5 h-9 rounded-full px-3.5 text-xs font-semibold bg-midnight text-white hover:bg-onyx transition-colors";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={triggerClassName ?? triggerCls}>
        <BellPlus className="h-3.5 w-3.5" />
        <span>Email me when this changes</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-midnight/30 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-background p-6 shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <Dialog.Close className="absolute right-3 top-3 h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt">
            <X className="h-4 w-4" />
          </Dialog.Close>

          {status === "saved" ? (
            <div className="space-y-3">
              <div className="h-10 w-10 rounded-full bg-accent-soft grid place-items-center">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <Dialog.Title className="font-display font-extrabold text-xl">
                Saved.
              </Dialog.Title>
              <Dialog.Description className="text-sm text-foreground-muted leading-relaxed">
                We&apos;ll email{" "}
                <span className="font-mono text-foreground">{email}</span> a{" "}
                {cadence} digest of new {copy.deliverable} matching{" "}
                <span className="font-semibold text-foreground">{label}</span>.
                You can unsubscribe with one click from any email.
              </Dialog.Description>
              <Button
                onClick={() => {
                  setOpen(false);
                  setStatus("idle");
                  setEmail("");
                }}
                className="w-full mt-2"
              >
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Dialog.Title className="font-display font-extrabold text-xl mb-1">
                  {copy.headline}
                </Dialog.Title>
                <Dialog.Description className="text-sm text-foreground-muted leading-relaxed">
                  {copy.helper}
                </Dialog.Description>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Search name</label>
                <Input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g., Series A B2B SaaS in Wasatch Front"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Email</label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Cadence</label>
                <div className="flex gap-2">
                  {(["weekly", "daily"] as const).map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setCadence(c)}
                      className={`h-9 px-3 rounded-md border text-xs font-semibold capitalize transition-colors ${
                        cadence === c
                          ? "border-primary bg-accent-soft/40 text-foreground"
                          : "border-border hover:bg-background-alt text-foreground-muted"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <Button
                type="submit"
                disabled={status === "saving" || !email}
                className="w-full"
              >
                {status === "saving" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" />
                    Email me {cadence}
                  </>
                )}
              </Button>

              <p className="text-[11px] text-foreground-muted leading-snug pt-1 border-t border-border">
                We don&apos;t share your email. One-click unsubscribe in every
                digest. Audit log captures the timestamp + IP.
              </p>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
