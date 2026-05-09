import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Startup } from "@/lib/startup";
import { Nav } from "@/components/nav";
import { EditProfileForm } from "@/components/claim/edit-profile-form";
import { PhotoGalleryEditor } from "@/components/claim/photo-gallery-editor";
import { JobsEditor } from "@/components/claim/jobs-editor";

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
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, og_image_url, claimed_by"
    )
    .eq("id", id)
    .single();

  const startup = (data ?? null) as (Startup & { claimed_by: string | null }) | null;
  if (!startup) notFound();
  if (startup.claimed_by !== user.user.id) {
    redirect(`/claim/${id}`);
  }

  // Fetch photos with public URLs and current job postings
  const [{ data: photoRows }, { data: jobRows }] = await Promise.all([
    supabase
      .from("startup_photos")
      .select("id, storage_path, caption, position")
      .eq("startup_id", startup.id)
      .order("position"),
    supabase
      .from("startup_jobs")
      .select("id, title, link")
      .eq("startup_id", startup.id)
      .order("posted_at"),
  ]);

  const photos = (photoRows ?? []).map((p) => {
    const { data } = supabase.storage
      .from("startup-photos")
      .getPublicUrl(p.storage_path);
    return {
      id: p.id as string,
      storage_path: p.storage_path as string,
      caption: (p.caption as string | null) ?? null,
      position: p.position as number,
      publicUrl: data.publicUrl,
    };
  });

  const jobs = (jobRows ?? []).map((j) => ({
    id: j.id as string,
    title: j.title as string,
    link: (j.link as string | null) ?? null,
  }));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-2xl px-6 py-10 space-y-6">
        <Link
          href={`/startups?startup=${startup.id}`}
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

        <div className="rounded-2xl border border-border bg-background p-6 space-y-4">
          <div>
            <p className="eyebrow !mb-1">Photo gallery</p>
            <p className="text-sm text-foreground-muted leading-snug">
              Up to 6 photos appear in your slide-over on the investor map.
              Office, product shots, team — whatever shows the company best.
            </p>
          </div>
          <PhotoGalleryEditor startupId={startup.id} initial={photos} />
        </div>

        <div className="rounded-2xl border border-border bg-background p-6 space-y-4">
          <div>
            <p className="eyebrow !mb-1">Open job postings</p>
            <p className="text-sm text-foreground-muted leading-snug">
              Add roles you&apos;re currently hiring for. They appear on your
              listing in the Map slide-over and on the Talent page.
            </p>
          </div>
          <JobsEditor startupId={startup.id} initial={jobs} />
        </div>

        <p className="text-xs text-foreground-muted flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3" />
          GOED can review the audit log at any time.
        </p>
      </main>
    </>
  );
}
