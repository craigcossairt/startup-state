import { Nav } from "@/components/nav";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { ArrowUpRight, Bell, ChevronLeft, ChevronRight, Megaphone, ShieldCheck, FileSearch, Inbox } from "lucide-react";
import Link from "next/link";
import { PendingSubmissions } from "@/components/admin/pending-submissions";
import { AuditLog } from "@/components/admin/audit-log";
import { TylerCard } from "@/components/admin/tyler-card";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

type AuditRow = {
  id: number;
  startup_id: string | null;
  actor_id: string | null;
  actor_email: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
};

type ClaimRow = {
  id: string;
  startup_id: string | null;
  requester_email: string;
  requester_domain: string;
  status: string;
  created_at: string;
  verified_at: string | null;
};

type PendingStartup = {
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

type SavedSearch = {
  id: string;
  email: string;
  scope: "navigator" | "map" | "talent";
  label: string | null;
  cadence: "daily" | "weekly";
  created_at: string;
  last_sent_at: string | null;
};

type OutreachList = {
  id: string;
  slug: string;
  title: string;
  audience: string | null;
  created_at: string;
};

type AdminSearchParams = {
  audit_page?: string;
  saved_page?: string;
};

function parsePage(value: string | undefined): number {
  const n = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

async function fetchAdmin(auditPage: number, savedPage: number) {
  const auditFrom = (auditPage - 1) * PAGE_SIZE;
  const auditTo = auditFrom + PAGE_SIZE - 1;
  const savedFrom = (savedPage - 1) * PAGE_SIZE;
  const savedTo = savedFrom + PAGE_SIZE - 1;

  try {
    const supabase = createSupabaseServiceClient();
    const [audits, claims, startups, pending, saved, outreach] = await Promise.all([
      supabase
        .from("startup_audit_log")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(auditFrom, auditTo),
      supabase
        .from("claim_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("startups").select("id, name"),
      supabase
        .from("startups")
        .select(
          "id, name, website, description, city, region, sector, stage, created_at"
        )
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("saved_searches")
        .select("id, email, scope, label, cadence, created_at, last_sent_at", {
          count: "exact",
        })
        .is("unsubscribed_at", null)
        .order("created_at", { ascending: false })
        .range(savedFrom, savedTo),
      supabase
        .from("outreach_lists")
        .select("id, slug, title, audience, created_at")
        .order("created_at", { ascending: false }),
    ]);
    return {
      audits: (audits.data ?? []) as AuditRow[],
      auditTotal: audits.count ?? 0,
      claims: (claims.data ?? []) as ClaimRow[],
      pending: (pending.data ?? []) as PendingStartup[],
      saved: (saved.data ?? []) as SavedSearch[],
      savedTotal: saved.count ?? 0,
      outreach: (outreach.data ?? []) as OutreachList[],
      startupName: new Map<string, string>(
        ((startups.data ?? []) as { id: string; name: string }[]).map((s) => [
          s.id,
          s.name,
        ])
      ),
      error: null as string | null,
    };
  } catch (err) {
    return {
      audits: [] as AuditRow[],
      auditTotal: 0,
      claims: [] as ClaimRow[],
      pending: [] as PendingStartup[],
      saved: [] as SavedSearch[],
      savedTotal: 0,
      outreach: [] as OutreachList[],
      startupName: new Map<string, string>(),
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const sp = await searchParams;
  const auditPage = parsePage(sp.audit_page);
  const savedPage = parsePage(sp.saved_page);

  const {
    audits,
    auditTotal,
    claims,
    pending,
    saved,
    savedTotal,
    outreach,
    startupName,
    error,
  } = await fetchAdmin(auditPage, savedPage);

  // New section order: actions first, then operational, then read-only.
  const sections: { id: string; label: string; count: number }[] = [
    { id: "pending", label: "Pending submissions", count: pending.length },
    { id: "claims", label: "Claim queue", count: claims.length },
    { id: "outreach", label: "Outreach lists", count: outreach.length },
    { id: "saved-searches", label: "Saved-search subscribers", count: savedTotal },
    { id: "audit", label: "Audit log", count: auditTotal },
  ];

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-[1280px] px-6 py-10 grid grid-cols-1 lg:grid-cols-[15rem_1fr] gap-8">
        {/* SIDE NAV */}
        <aside className="lg:sticky lg:top-20 self-start">
          <div className="space-y-1">
            <p className="eyebrow !mb-2 !text-[0.6rem]">Admin · GOED</p>
            <h1 className="font-display font-extrabold text-2xl tracking-tight mb-4">
              Operations
            </h1>
            <nav className="space-y-0.5">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm text-foreground-muted hover:bg-background-alt hover:text-foreground transition-colors"
                >
                  <span>{s.label}</span>
                  <span className="text-xs tabular-nums opacity-70">{s.count}</span>
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="space-y-8 min-w-0">
        <div className="space-y-2">
          <p className="serif-italic text-foreground-muted">
            A read-only window for GOED staff. In production this would be
            gated by GOED-domain SSO.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-semibold mb-1">Could not read admin tables.</p>
            <p className="opacity-80">
              The service-role key isn&apos;t available in this environment.
              Run with the Vercel-injected env or set{" "}
              <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
              locally. Error: {error}
            </p>
          </div>
        )}

        {/* PENDING SUBMISSIONS — action required, top of page */}
        <section id="pending" className="scroll-mt-20 rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">
              Pending submissions
            </h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {pending.length} awaiting review
            </span>
          </header>
          <PendingSubmissions pending={pending} />
        </section>

        {/* CLAIM QUEUE — action required */}
        <section id="claims" className="scroll-mt-20 rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">Claim queue</h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {claims.length} most recent
            </span>
          </header>

          {claims.length === 0 ? (
            <p className="text-sm text-foreground-muted py-2">
              No claim requests yet.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-foreground-muted">
                    <Th>Startup</Th>
                    <Th>Requester</Th>
                    <Th>Domain</Th>
                    <Th>Status</Th>
                    <Th>Requested</Th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((c) => (
                    <tr key={c.id} className="border-b border-border/60">
                      <Td>{startupName.get(c.startup_id ?? "") ?? "—"}</Td>
                      <Td className="font-mono text-xs">{c.requester_email}</Td>
                      <Td className="font-mono text-xs">{c.requester_domain}</Td>
                      <Td>
                        <span
                          className={
                            c.status === "verified"
                              ? "text-primary font-semibold"
                              : c.status === "rejected"
                              ? "text-red-600"
                              : "text-foreground-muted"
                          }
                        >
                          {c.status}
                        </span>
                      </Td>
                      <Td className="text-xs text-foreground-muted">
                        {new Date(c.created_at).toLocaleString()}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* OUTREACH LISTS — operational curation */}
        <section id="outreach" className="scroll-mt-20 rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">
              Investor + talent outreach lists
            </h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {outreach.length} curated
            </span>
          </header>
          <p className="text-xs text-foreground-muted leading-relaxed">
            GOEO-curated, shareable read-only landing pages for global investor
            outreach + targeted talent campaigns. Each one filters the live
            startup database by the saved criteria and renders with the
            current data — no manual maintenance.
          </p>
          {outreach.length === 0 ? (
            <p className="text-sm text-foreground-muted py-2">No lists yet.</p>
          ) : (
            <ul className="space-y-2">
              {outreach.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:border-primary/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{o.title}</p>
                    <p className="text-[11px] text-foreground-muted">
                      Audience: {o.audience ?? "general"} · /list/{o.slug}
                    </p>
                  </div>
                  <Link
                    href={`/list/${o.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline shrink-0"
                  >
                    Open
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* SAVED SEARCHES — paginated */}
        <section id="saved-searches" className="scroll-mt-20 rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">
              Saved-search subscribers
            </h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {savedTotal} active
            </span>
          </header>
          {saved.length === 0 ? (
            <p className="text-sm text-foreground-muted py-2">
              {savedPage > 1
                ? "No more subscribers on this page."
                : "No subscribers yet."}
            </p>
          ) : (
            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-foreground-muted">
                    <th className="font-semibold px-3 py-2">Subscriber</th>
                    <th className="font-semibold px-3 py-2">Search</th>
                    <th className="font-semibold px-3 py-2">Surface</th>
                    <th className="font-semibold px-3 py-2">Cadence</th>
                    <th className="font-semibold px-3 py-2">Last sent</th>
                  </tr>
                </thead>
                <tbody>
                  {saved.map((s) => (
                    <tr key={s.id} className="border-b border-border/60">
                      <td className="px-3 py-2.5 font-mono text-xs">{s.email}</td>
                      <td className="px-3 py-2.5">{s.label ?? "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-background-alt text-xs">
                          {s.scope}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs">{s.cadence}</td>
                      <td className="px-3 py-2.5 text-xs text-foreground-muted">
                        {s.last_sent_at
                          ? new Date(s.last_sent_at).toLocaleDateString()
                          : "Never (queued)"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            page={savedPage}
            pageSize={PAGE_SIZE}
            total={savedTotal}
            paramName="saved_page"
            anchor="saved-searches"
          />
          <p className="text-[11px] text-foreground-muted pt-2 border-t border-border">
            Digests run via a Supabase cron job (configured separately): each
            run queries new matches since <code>last_sent_at</code> and emails a
            linked summary. The sender service (Resend) is configured in
            production env.
          </p>
        </section>

        {/* AUDIT LOG — paginated, read-only */}
        <section id="audit" className="scroll-mt-20 rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">
              Startup edit audit log
            </h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {auditTotal} total
            </span>
          </header>

          <AuditLog
            audits={audits.map((a) => ({
              id: a.id,
              startup_id: a.startup_id,
              actor_email: a.actor_email,
              before_data: a.before_data,
              after_data: a.after_data,
              created_at: a.created_at,
            }))}
            startupName={Object.fromEntries(startupName)}
          />
          <Pagination
            page={auditPage}
            pageSize={PAGE_SIZE}
            total={auditTotal}
            paramName="audit_page"
            anchor="audit"
          />
        </section>

        {/* TYLER EASTER EGG */}
        <TylerCard />
        </div>
      </main>
    </>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="font-semibold text-xs px-3 py-2">{children}</th>;
}
function Td({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-3 py-2.5 ${className ?? ""}`}>{children}</td>;
}

/**
 * Server-rendered pagination control. URL params survive refresh + share.
 * Each section uses its own param (audit_page, saved_page) so paginating
 * one doesn't reset the other.
 */
function Pagination({
  page,
  pageSize,
  total,
  paramName,
  anchor,
}: {
  page: number;
  pageSize: number;
  total: number;
  paramName: string;
  anchor: string;
}) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (lastPage <= 1) return null;

  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(lastPage, page + 1);
  const prevHref = `?${paramName}=${prevPage}#${anchor}`;
  const nextHref = `?${paramName}=${nextPage}#${anchor}`;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between gap-3 pt-2 text-xs text-foreground-muted">
      <span>
        {start}–{end} of {total}
      </span>
      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link
            href={prevHref}
            scroll={false}
            className="inline-flex items-center gap-1 h-7 rounded-md px-2 hover:bg-background-alt hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-3 w-3" />
            Prev
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 h-7 rounded-md px-2 opacity-40">
            <ChevronLeft className="h-3 w-3" />
            Prev
          </span>
        )}
        <span className="px-2 tabular-nums">
          Page {page} of {lastPage}
        </span>
        {page < lastPage ? (
          <Link
            href={nextHref}
            scroll={false}
            className="inline-flex items-center gap-1 h-7 rounded-md px-2 hover:bg-background-alt hover:text-foreground transition-colors"
          >
            Next
            <ChevronRight className="h-3 w-3" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 h-7 rounded-md px-2 opacity-40">
            Next
            <ChevronRight className="h-3 w-3" />
          </span>
        )}
      </div>
    </div>
  );
}
