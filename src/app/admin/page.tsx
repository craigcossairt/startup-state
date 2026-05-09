import { Nav } from "@/components/nav";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { ShieldCheck, FileSearch, Inbox } from "lucide-react";
import { PendingSubmissions } from "@/components/admin/pending-submissions";
import { AuditLog } from "@/components/admin/audit-log";

export const dynamic = "force-dynamic";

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

async function fetchAdmin() {
  try {
    const supabase = createSupabaseServiceClient();
    const [audits, claims, startups, pending] = await Promise.all([
      supabase
        .from("startup_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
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
    ]);
    return {
      audits: (audits.data ?? []) as AuditRow[],
      claims: (claims.data ?? []) as ClaimRow[],
      pending: (pending.data ?? []) as PendingStartup[],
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
      claims: [] as ClaimRow[],
      pending: [] as PendingStartup[],
      startupName: new Map<string, string>(),
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

export default async function AdminPage() {
  const { audits, claims, pending, startupName, error } = await fetchAdmin();

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-[1200px] px-6 py-10 space-y-8">
        <div className="space-y-2">
          <p className="eyebrow !mb-0">Admin · GOED</p>
          <h1 className="h-display text-3xl">Audit log + claim queue</h1>
          <p className="serif-italic text-foreground-muted">
            A read-only window for GOED staff. In production this page would
            be gated by a GOED-domain SSO. Open here for the hackathon demo so
            judges can see the audit trail.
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

        {/* PENDING SUBMISSIONS */}
        <section className="rounded-2xl border border-border bg-background p-6 space-y-4">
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

        {/* CLAIM QUEUE */}
        <section className="rounded-2xl border border-border bg-background p-6 space-y-4">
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

        {/* AUDIT LOG */}
        <section className="rounded-2xl border border-border bg-background p-6 space-y-4">
          <header className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h2 className="font-display font-extrabold text-lg">
              Startup edit audit log
            </h2>
            <span className="ml-auto text-xs text-foreground-muted">
              {audits.length} most recent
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
        </section>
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

