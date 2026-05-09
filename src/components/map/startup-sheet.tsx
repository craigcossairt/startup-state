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
import { CompanyLogo } from "@/components/company-logo";
import {
  SECTOR_COLORS,
  SECTOR_LABEL,
  STAGE_LABEL,
  type Startup,
} from "@/lib/startup";
import Link from "next/link";

type Photo = { url: string; caption: string | null };
type Job = { title: string; link: string | null };

type Props = {
  startup: Startup | null;
  photos?: Photo[];
  jobs?: Job[];
  onClose: () => void;
};

export function StartupSheet({
  startup,
  photos = [],
  jobs = [],
  onClose,
}: Props) {
  return (
    <Dialog.Root
      open={!!startup}
      onOpenChange={(o) => !o && onClose()}
      modal={false}
    >
      <Dialog.Portal>
        <Dialog.Content
          className={[
            // Mobile: full-screen sheet
            "fixed inset-0 z-30 bg-background sm:inset-auto",
            // Desktop: floating card to the right of map, leaves nav + filter bar clickable
            "sm:right-3 sm:top-[7.25rem] sm:bottom-3 sm:left-auto",
            "sm:w-[28rem] sm:max-w-[calc(100vw-1.5rem)]",
            "sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl",
            "overflow-hidden",
            "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right",
          ].join(" ")}
          onInteractOutside={(e) => e.preventDefault()}
        >
          {startup && (
            <Body startup={startup} photos={photos} jobs={jobs} onClose={onClose} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Body({
  startup,
  photos,
  jobs,
  onClose,
}: {
  startup: Startup;
  photos: Photo[];
  jobs: Job[];
  onClose: () => void;
}) {
  const websiteUrl = startup.website
    ? startup.website.startsWith("http")
      ? startup.website
      : `https://${startup.website}`
    : null;
  const domain = startup.website
    ? startup.website
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0]
    : null;

  // Tighter address: drop ", UT" and trailing zip noise if needed
  const address = startup.full_address ?? null;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* OG IMAGE BANNER (when available and no manual photos override) */}
      {startup.og_image_url && photos.length === 0 && (
        <div className="relative h-32 w-full overflow-hidden bg-background-alt">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={startup.og_image_url}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, transparent 0%, transparent 60%, var(--background) 100%)`,
            }}
          />
        </div>
      )}

      {/* HEADER BAND with sector-tinted gradient */}
      <div
        className="relative px-6 pt-5 pb-5 border-b border-border"
        style={{
          background: `linear-gradient(135deg, ${SECTOR_COLORS[startup.sector]}1a 0%, transparent 70%)`,
        }}
      >
        <div className="absolute right-2 top-2 flex items-center gap-1">
          <Link
            href={`/claim/${startup.id}`}
            title={`Claim ${startup.name}`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-foreground-muted hover:text-primary hover:bg-background-alt transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Link>
          <Dialog.Close
            onClick={onClose}
            className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-background-alt transition-colors"
          >
            <X className="h-4 w-4" />
          </Dialog.Close>
        </div>

        <div className="flex items-center gap-3 mb-3">
          <CompanyLogo
            website={startup.website}
            name={startup.name}
            color={SECTOR_COLORS[startup.sector]}
            className="h-14 w-14"
            square
          />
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

        <div className="flex flex-wrap items-center gap-1.5">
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

      {/* BODY */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {photos.length > 0 && (
          <div className="-mx-6 -mt-5 mb-1">
            <div className="flex gap-1 overflow-x-auto px-6 pb-2 snap-x snap-mandatory">
              {photos.map((photo, i) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={i}
                  src={photo.url}
                  alt={photo.caption ?? ""}
                  className="snap-start h-44 w-auto rounded-md object-cover bg-background-alt shrink-0"
                  loading={i === 0 ? "eager" : "lazy"}
                />
              ))}
            </div>
          </div>
        )}

        {startup.description && (
          <p className="text-sm leading-relaxed text-foreground">
            {startup.description}
          </p>
        )}

        {address && (
          <Section label="Address">
            <p className="text-sm leading-snug">{address}</p>
          </Section>
        )}

        <Section label="At a glance">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Stat
              label="Employees"
              value={startup.employees_bucket}
              icon={<Users className="h-3 w-3" />}
            />
            <Stat label="Revenue" value={startup.revenue_bucket} />
            <Stat
              label="Founded"
              value={startup.founding_year ? String(startup.founding_year) : "—"}
            />
            <Stat label="Region" value={startup.region ?? "—"} />
          </dl>
        </Section>

        {jobs.length > 0 && (
          <Section label={`Open roles (${jobs.length})`}>
            <ul className="space-y-1.5">
              {jobs.map((j, i) => (
                <li key={i}>
                  {j.link ? (
                    <a
                      href={j.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block px-3 py-2 rounded-md border border-border hover:border-primary/40 hover:bg-background-alt transition-colors"
                    >
                      <span className="text-sm font-semibold text-foreground">{j.title}</span>
                      <span className="block text-[11px] text-foreground-muted truncate">
                        {j.link}
                      </span>
                    </a>
                  ) : (
                    <div className="px-3 py-2 rounded-md border border-border">
                      <span className="text-sm font-semibold">{j.title}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section label="Links">
          <div className="space-y-2">
            {websiteUrl ? (
              <Button asChild variant="outline" className="w-full justify-start">
                <a href={websiteUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  {domain}
                </a>
              </Button>
            ) : (
              <p className="text-xs italic text-foreground-muted">No website on file.</p>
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
        </Section>

        <p className="text-[10px] text-foreground-muted leading-snug pt-3 border-t border-border">
          Own this company?{" "}
          <Link
            href={`/claim/${startup.id}`}
            className="font-semibold text-primary hover:underline"
          >
            Claim this listing →
          </Link>{" "}
          Magic-link verification to{" "}
          <span className="font-mono text-foreground">{domain ?? "your-company.com"}</span>.
        </p>
      </div>
    </div>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <p className="eyebrow !mb-0 !text-[0.6rem]">{label}</p>
      {children}
    </section>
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
      <dd className="font-semibold text-foreground mt-0.5 text-sm">{value}</dd>
    </div>
  );
}
