"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ScoredResource, Reason } from "@/lib/matching";

type Props = {
  scored: ScoredResource[];
  /** How many to show by default. Pagination is controlled inside. */
  initialLimit?: number;
};

export function ResourceList({ scored, initialLimit = 24 }: Props) {
  const [limit, setLimit] = React.useState(initialLimit);

  // Reset pagination if the list shape changed dramatically
  React.useEffect(() => {
    setLimit(initialLimit);
  }, [scored.length, initialLimit]);

  const top = scored.filter((s) => s.score > 0);
  const rest = scored.filter((s) => s.score === 0);
  const visible = top.slice(0, limit);
  const moreTop = Math.max(0, top.length - limit);

  return (
    <div className="space-y-4">
      <p className="text-xs text-foreground-muted">
        Showing <span className="font-semibold text-foreground">{visible.length}</span>{" "}
        of {top.length} matched · {scored.length} total in the directory
      </p>

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AnimatePresence initial={false}>
          {visible.map((s, idx) => (
            <motion.li
              key={s.resource.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { delay: idx * 0.02 } }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.2, 0.6, 0.2, 1] }}
            >
              <Card scored={s} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {moreTop > 0 && (
        <button
          onClick={() => setLimit((l) => l + 24)}
          className="text-sm font-semibold text-primary hover:underline"
        >
          Show {Math.min(24, moreTop)} more matched →
        </button>
      )}

      {rest.length > 0 && (
        <details className="border-t border-border pt-4 mt-6">
          <summary className="cursor-pointer text-sm text-foreground-muted hover:text-foreground">
            {rest.length} more resources in the directory (lower relevance)
          </summary>
          <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {rest.slice(0, 24).map((s) => (
              <li key={s.resource.id}>
                <Card scored={s} muted />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Card({ scored, muted }: { scored: ScoredResource; muted?: boolean }) {
  const r = scored.resource;
  const desc = r.description?.replace(/^"+|"+$/g, "").slice(0, 240);
  return (
    <article
      className={`group h-full rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-md ${
        muted ? "opacity-70" : ""
      }`}
    >
      <header className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display font-bold text-base leading-snug">
          {r.title}
        </h3>
        {!muted && scored.reasons.length > 0 && (
          <span
            className="shrink-0 mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full bg-accent-soft text-midnight text-[10px] font-extrabold tabular-nums"
            title={`Match score: ${scored.score.toFixed(1)}`}
          >
            {Math.min(99, Math.round(scored.score * 10))}
          </span>
        )}
      </header>

      {desc && (
        <p className="text-sm text-foreground-muted leading-relaxed line-clamp-3">
          {desc}
          {r.description && r.description.length > 240 ? "…" : ""}
        </p>
      )}

      {scored.reasons.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {scored.reasons.map((reason, i) => (
            <ReasonChip key={i} reason={reason} />
          ))}
        </div>
      )}

      <footer className="mt-3 flex items-center gap-3 text-xs">
        {r.link && (
          <a
            href={r.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            Visit
          </a>
        )}
        {r.email && (
          <a
            href={`mailto:${r.email}`}
            className="inline-flex items-center gap-1 text-foreground-muted hover:text-foreground"
          >
            <Mail className="h-3 w-3" />
            {r.email}
          </a>
        )}
      </footer>
    </article>
  );
}

function ReasonChip({ reason }: { reason: Reason }) {
  const styles =
    {
      goal: "border-primary/30 bg-accent-soft/40 text-midnight",
      community: "border-purple-500/30 bg-purple-50 text-purple-700",
      industry: "border-blue-500/30 bg-blue-50 text-blue-700",
      stage: "border-orange-500/30 bg-orange-50 text-orange-700",
      any: "border-border bg-background-alt text-foreground-muted",
    }[reason.kind] ?? "border-border bg-background-alt text-foreground-muted";
  return (
    <Badge
      variant="outline"
      className={`text-[10px] font-semibold rounded-full ${styles}`}
    >
      {reason.label}
    </Badge>
  );
}
