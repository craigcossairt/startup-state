import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Startup } from "@/lib/startup";
import { Nav } from "@/components/nav";
import { ClaimForm } from "@/components/claim/claim-form";
import { CompanyLogo } from "@/components/company-logo";
import { SECTOR_COLORS } from "@/lib/startup";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function fetchStartup(id: string): Promise<Startup | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("startups")
    .select(
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, og_image_url"
    )
    .eq("id", id)
    .single();
  return (data ?? null) as Startup | null;
}

export default async function ClaimPage({ params }: Props) {
  const { id } = await params;
  const startup = await fetchStartup(id);
  if (!startup) notFound();

  const domain = startup.website
    ? startup.website
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0]
    : null;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-2xl px-6 py-10 space-y-6">
        <Link
          href={`/map?startup=${startup.id}`}
          className="inline-flex items-center gap-1 text-sm text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to {startup.name}
        </Link>

        <div className="flex items-start gap-4">
          <CompanyLogo
            website={startup.website}
            name={startup.name}
            color={SECTOR_COLORS[startup.sector]}
            className="h-16 w-16"
            square
          />
          <div className="space-y-1.5">
            <p className="eyebrow !mb-0">Claim listing</p>
            <h1 className="h-display text-3xl">{startup.name}</h1>
            <p className="serif-italic text-foreground-muted">
              Verify you represent this company by signing in with an email at{" "}
              <span className="font-mono text-foreground">{domain ?? "your-company.com"}</span>.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-6 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div className="text-sm text-foreground-muted leading-relaxed">
              <p className="text-foreground font-semibold mb-1">
                How verification works
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>You enter an email at the company&apos;s website domain.</li>
                <li>We email you a one-time sign-in link.</li>
                <li>Once you sign in, this listing is yours to edit.</li>
                <li>Every change is recorded in an audit log for GOED.</li>
              </ol>
            </div>
          </div>

          <ClaimForm startupId={startup.id} domain={domain} />
        </div>
      </main>
    </>
  );
}
