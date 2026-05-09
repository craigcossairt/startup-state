import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Startup } from "@/lib/startup";
import {
  MapClient,
  type StartupPhotos,
  type StartupJobs,
} from "@/components/map/map-client";

export const dynamic = "force-dynamic";

async function fetchData(): Promise<{
  startups: Startup[];
  photosByStartup: StartupPhotos;
  jobsByStartup: StartupJobs;
}> {
  const supabase = await createSupabaseServerClient();
  const [startupsRes, photosRes, jobsRes] = await Promise.all([
    supabase
      .from("startups")
      .select(
        "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, og_image_url"
      )
      .order("name"),
    supabase
      .from("startup_photos")
      .select("startup_id, storage_path, caption, position")
      .order("position"),
    supabase
      .from("startup_jobs")
      .select("startup_id, title, link")
      .order("posted_at"),
  ]);

  if (startupsRes.error) console.error(startupsRes.error);
  const startups = (startupsRes.data ?? []) as Startup[];

  const photosByStartup: StartupPhotos = {};
  for (const p of photosRes.data ?? []) {
    const { data } = supabase.storage
      .from("startup-photos")
      .getPublicUrl(p.storage_path as string);
    const list = photosByStartup[p.startup_id as string] ?? [];
    list.push({
      url: data.publicUrl,
      caption: (p.caption as string | null) ?? null,
    });
    photosByStartup[p.startup_id as string] = list;
  }

  const jobsByStartup: StartupJobs = {};
  for (const j of jobsRes.data ?? []) {
    const list = jobsByStartup[j.startup_id as string] ?? [];
    list.push({
      title: j.title as string,
      link: (j.link as string | null) ?? null,
    });
    jobsByStartup[j.startup_id as string] = list;
  }

  return { startups, photosByStartup, jobsByStartup };
}

export default async function MapPage() {
  const { startups, photosByStartup, jobsByStartup } = await fetchData();
  return (
    <Suspense fallback={null}>
      <MapClient
        startups={startups}
        photosByStartup={photosByStartup}
        jobsByStartup={jobsByStartup}
      />
    </Suspense>
  );
}
