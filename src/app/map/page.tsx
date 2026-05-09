import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Startup } from "@/lib/startup";
import { MapClient } from "@/components/map/map-client";

export const dynamic = "force-dynamic";

async function fetchStartups(): Promise<Startup[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("startups")
    .select(
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url"
    )
    .order("name");
  if (error) {
    console.error("Failed to fetch startups:", error);
    return [];
  }
  return (data ?? []) as Startup[];
}

export default async function MapPage() {
  const startups = await fetchStartups();
  return (
    <Suspense fallback={null}>
      <MapClient startups={startups} />
    </Suspense>
  );
}
