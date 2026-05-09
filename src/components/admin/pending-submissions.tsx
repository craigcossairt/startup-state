"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Pending = {
  id: string;
  name: string;
  website: string | null;
  description: string | null;
  city: string | null;
  region: string | null;
  sector: string;
  stage: string | null;
  created_at: string;
};

export function PendingSubmissions({ pending }: { pending: Pending[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  if (pending.length === 0) {
    return <p className="text-sm text-foreground-muted py-2">No submissions awaiting review.</p>;
  }

  const handle = async (id: string, action: "approve" | "reject") => {
    setBusy(id);
    setError(null);
    try {
      const res = await fetch("/api/map/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startupId: id, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      {pending.map((p) => (
        <article
          key={p.id}
          className="rounded-lg border border-border p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start"
        >
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 mb-1">
              <h3 className="font-display font-bold text-base truncate">
                {p.name}
              </h3>
              {p.website && (
                <a
                  href={p.website.startsWith("http") ? p.website : `https://${p.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline inline-flex items-center gap-0.5"
                >
                  <ExternalLink className="h-3 w-3" />
                  {p.website.replace(/^https?:\/\//, "").replace(/^www\./, "")}
                </a>
              )}
            </div>
            <p className="text-xs text-foreground-muted">
              {p.sector} · {p.stage ?? "—"} · {p.city ?? "—"}
              {p.region ? `, ${p.region}` : ""} ·{" "}
              <span className="opacity-70">
                {new Date(p.created_at).toLocaleString()}
              </span>
            </p>
            {p.description && (
              <p className="text-sm text-foreground-muted mt-2 line-clamp-3 leading-snug">
                {p.description}
              </p>
            )}
          </div>
          <div className="flex sm:flex-col items-stretch gap-2 shrink-0">
            <Button
              onClick={() => handle(p.id, "approve")}
              disabled={busy === p.id}
              size="sm"
            >
              {busy === p.id ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              Approve
            </Button>
            <Button
              onClick={() => handle(p.id, "reject")}
              disabled={busy === p.id}
              size="sm"
              variant="ghost"
            >
              <X className="h-3 w-3" />
              Reject
            </Button>
          </div>
        </article>
      ))}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
