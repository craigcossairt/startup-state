import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Slim startup list for the Ask the Navigator chat — small enough to
 * inject in the system prompt but rich enough for tool-driven filtering.
 */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("startups")
    .select("id, name, sector, stage, region, city, is_hiring, description")
    .eq("status", "published")
    .order("name");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ startups: data ?? [] });
}
