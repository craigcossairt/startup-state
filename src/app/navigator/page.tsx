import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Resource } from "@/lib/matching";
import { NavigatorClient } from "@/components/navigator/navigator-client";

export const dynamic = "force-dynamic";

async function fetchResources(): Promise<Resource[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("resources")
    .select("id, external_id, title, description, communities, industries, locations, topics, link, email")
    .order("title");
  if (error) {
    console.error("Failed to fetch resources:", error);
    return [];
  }
  return (data ?? []) as Resource[];
}

export default async function NavigatorPage() {
  const resources = await fetchResources();
  return (
    <Suspense fallback={null}>
      <NavigatorClient resources={resources} />
    </Suspense>
  );
}
