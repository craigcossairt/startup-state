import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Startup } from "@/lib/startup";
import { Nav } from "@/components/nav";
import { EditProfileForm } from "@/components/claim/edit-profile-form";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EditProfilePage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) redirect(`/claim/${id}`);

  const { data } = await supabase
    .from("startups")
    .select(
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, claimed_by"
    )
    .eq("id", id)
    .single();

  const startup = (data ?? null) as (Startup & { claimed_by: string | null }) | null;
  if (!startup) notFound();
  if (startup.claimed_by !== user.user.id) {
    redirect(`/claim/${id}`);
  }

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-2xl px-6 py-10 space-y-6">
        <Link
          href={`/map?startup=${startup.id}`}
          className="inline-flex items-center gap-1 text-sm text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to map
        </Link>

        <div className="space-y-2">
          <p className="eyebrow !mb-0">Edit listing</p>
          <h1 className="h-display text-3xl">{startup.name}</h1>
          <p className="serif-italic text-foreground-muted">
            Verified as{" "}
            <span className="font-mono text-foreground">{user.user.email}</span>.
            Every change you save is recorded in an audit log.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-background p-6">
          <EditProfileForm startup={startup} />
        </div>

        <p className="text-xs text-foreground-muted flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3" />
          GOED can review the audit log at any time.
        </p>
      </main>
    </>
  );
}
