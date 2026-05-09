"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Briefcase,
  ExternalLink,
  MapPin,
  Pencil,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  SECTOR_COLORS,
  SECTOR_LABEL,
  STAGE_LABEL,
  type Startup,
} from "@/lib/startup";
import Link from "next/link";

type Props = {
  startup: Startup | null;
  onClose: () => void;
};

export function StartupSheet({ startup, onClose }: Props) {
  return (
    <Dialog.Root
      open={!!startup}
      onOpenChange={(o) => !o && onClose()}
      modal={false}
    >
      <Dialog.Portal>
        <Dialog.Content
          className="fixed right-0 top-0 z-40 h-full w-full sm:max-w-md bg-background shadow-2xl border-l border-border data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right"
          onInteractOutside={(e) => e.preventDefault()}
        >
          {startup && <Body startup={startup} onClose={onClose} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Body({ startup, onClose }: { startup: Startup; onClose: () => void }) {
  const websiteUrl = startup.website
    ? startup.website.startsWith("http")
      ? startup.website
      : `https://${startup.website}`
    : null;

  const domain = startup.website
    ? startup.website.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]
    : null;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header band with sector color */}
      <div
        className="relative px-6 pt-5 pb-4"
        style={{
          background: `linear-gradient(135deg, ${SECTOR_COLORS[startup.sector]}25 0%, transparent 60%)`,
        }}
      >
        <Dialog.Close
          onClick={onClose}
          className="absolute right-3 top-3 h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt transition-colors"
        >
          <X className="h-4 w-4" />
        </Dialog.Close>

        <div className="flex items-center gap-3 mb-3">
          {domain ? (
            <img
              src={`https://logo.clearbit.com/${domain}`}
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 rounded-lg border border-border bg-background object-contain"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : (
            <div
              className="h-12 w-12 rounded-lg grid place-items-center text-white font-display font-extrabold"
              style={{ background: SECTOR_COLORS[startup.sector] }}
            >
              {startup.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-display font-extrabold text-xl leading-tight truncate">
              {startup.name}
            </h2>
            {startup.city && (
              <p className="text-xs text-foreground-muted flex items-center gap-1 mt-0.5">
                <MapPin className="h-3 w-3" />
                {startup.city}
                {startup.region && (
                  <span className="opacity-70">· {startup.region}</span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant="default"
            className="rounded-full"
            style={{
              background: `${SECTOR_COLORS[startup.sector]}1a`,
              borderColor: `${SECTOR_COLORS[startup.sector]}55`,
              color: "var(--foreground)",
            }}
          >
            {SECTOR_LABEL[startup.sector]}
          </Badge>
          {startup.stage && (
            <Badge variant="default" className="rounded-full">
              {STAGE_LABEL[startup.stage]}
            </Badge>
          )}
          {startup.is_hiring && (
            <Badge variant="primary" className="rounded-full">
              <Briefcase className="h-3 w-3 mr-1" />
              Hiring
            </Badge>
          )}
          {startup.careers_url && (
            <a
              href={startup.careers_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View open roles →
            </a>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {startup.description ? (
          <p className="text-sm leading-relaxed text-foreground">
            {startup.description}
          </p>
        ) : (
          <p className="text-sm italic text-foreground-muted">
            No description on file. The owner can add one by claiming this listing.
          </p>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <Stat label="Employees" value={startup.employees_bucket} icon={<Users className="h-3 w-3" />} />
          <Stat label="Revenue" value={startup.revenue_bucket} />
          <Stat
            label="Founded"
            value={startup.founding_year ? String(startup.founding_year) : "—"}
          />
          <Stat label="Region" value={startup.region ?? "—"} />
        </dl>

        <div className="space-y-2">
          {websiteUrl && (
            <Button asChild variant="outline" className="w-full justify-start">
              <a href={websiteUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                {domain}
              </a>
            </Button>
          )}
          {startup.linkedin_url && (
            <Button asChild variant="outline" className="w-full justify-start">
              <a href={startup.linkedin_url} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden>
                  <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.27 2.36 4.27 5.43v6.31zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
                </svg>
                LinkedIn
              </a>
            </Button>
          )}
        </div>

        <div className="border-t border-border pt-4">
          <p className="eyebrow !text-[0.6rem] !mb-2">Own this company?</p>
          <Button asChild variant="primary" className="w-full">
            <Link href={`/claim/${startup.id}`}>
              <Pencil className="h-3.5 w-3.5" />
              Claim this listing
            </Link>
          </Button>
          <p className="text-[10px] text-foreground-muted mt-2 leading-snug">
            Verification by magic link to an email at{" "}
            <span className="font-mono text-foreground">{domain ?? "your-company.com"}</span>.
            All edits are recorded in an audit log.
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-foreground-muted flex items-center gap-1">
        {icon}
        {label}
      </dt>
      <dd className="font-semibold text-foreground mt-0.5">{value}</dd>
    </div>
  );
}
