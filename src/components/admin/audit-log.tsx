"use client";

import * as React from "react";
import { Search } from "lucide-react";

type AuditRow = {
  id: number;
  startup_id: string | null;
  actor_email: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  created_at: string;
};

type Props = {
  audits: AuditRow[];
  startupName: Record<string, string>;
};

export function AuditLog({ audits, startupName }: Props) {
  const [q, setQ] = React.useState("");

  const filtered = React.useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return audits;
    return audits.filter((a) => {
      const name = (startupName[a.startup_id ?? ""] ?? "").toLowerCase();
      const actor = (a.actor_email ?? "system").toLowerCase();
      return name.includes(s) || actor.includes(s);
    });
  }, [q, audits, startupName]);

  if (audits.length === 0) {
    return (
      <p className="text-sm text-foreground-muted py-2">No edits recorded yet.</p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by company or actor email…"
          className="h-9 w-full rounded-md border border-border bg-background pl-8 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
        />
      </div>
      {filtered.length === 0 ? (
        <p className="text-sm text-foreground-muted py-2">
          No matches for &ldquo;{q}&rdquo;.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((a) => (
            <li
              key={a.id}
              className="rounded-lg border border-border p-4 text-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-3 text-xs text-foreground-muted">
                <span className="font-mono">
                  #{a.id} · {startupName[a.startup_id ?? ""] ?? "(deleted startup)"}
                </span>
                <span>
                  {new Date(a.created_at).toLocaleString()}
                  {a.actor_email ? ` · ${a.actor_email}` : " · system"}
                </span>
              </div>
              <Diff before={a.before_data} after={a.after_data} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-foreground-muted pt-1">
        Showing {filtered.length} of {audits.length} entries.
      </p>
    </div>
  );
}

function Diff({
  before,
  after,
}: {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}) {
  if (!before && after) {
    return (
      <p className="text-xs text-primary">
        Created{after?.name ? ` "${String(after.name)}"` : ""}.
      </p>
    );
  }
  if (before && !after) return <p className="text-xs text-red-600">Deleted.</p>;
  if (!before || !after) return null;
  const changedKeys = Object.keys(after).filter(
    (k) =>
      JSON.stringify(before[k]) !== JSON.stringify(after[k]) &&
      k !== "updated_at"
  );
  if (changedKeys.length === 0) {
    return <p className="text-xs text-foreground-muted">No field-level changes.</p>;
  }
  return (
    <ul className="text-xs space-y-1">
      {changedKeys.map((k) => (
        <li key={k} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-mono text-foreground-muted">{k}:</span>
          <span className="line-through text-red-700/80 font-mono break-all">
            {fmt(before[k])}
          </span>
          <span className="text-foreground-muted">→</span>
          <span className="text-primary font-mono break-all">{fmt(after[k])}</span>
        </li>
      ))}
    </ul>
  );
}

function fmt(v: unknown): string {
  if (v === null || v === undefined) return "(null)";
  if (typeof v === "string") return v.length > 80 ? v.slice(0, 77) + "…" : v;
  return JSON.stringify(v);
}
