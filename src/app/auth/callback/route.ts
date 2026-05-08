import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const startupId = url.searchParams.get("startup");
  const next = startupId ? `/claim/${startupId}/edit` : "/";

  if (!code) {
    return NextResponse.redirect(new URL("/?auth=missing_code", req.url));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      new URL(`/?auth=failed&msg=${encodeURIComponent(error.message)}`, req.url)
    );
  }

  // Mark the claim verified + bind ownership
  if (startupId) {
    const { data: user } = await supabase.auth.getUser();
    if (user.user) {
      // Update the matching pending claim request
      await supabase
        .from("claim_requests")
        .update({ status: "verified", verified_at: new Date().toISOString(), requester_user_id: user.user.id })
        .eq("startup_id", startupId)
        .eq("requester_email", user.user.email!.toLowerCase())
        .eq("status", "pending");

      // Bind the startup to the user (if not already claimed)
      // Note: this UPDATE is gated by RLS — we use the special "first claim"
      // flow that allows binding the startup if claimed_by IS NULL.
      // For the hackathon we use a service-role server action; for now we
      // just attempt and accept silent failure if RLS blocks.
      await supabase
        .from("startups")
        .update({ claimed_by: user.user.id, claimed_at: new Date().toISOString() })
        .eq("id", startupId)
        .is("claimed_by", null);
    }
  }

  return NextResponse.redirect(new URL(next, req.url));
}
