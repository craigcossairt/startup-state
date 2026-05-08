import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const Body = z.object({
  startupId: z.string().uuid(),
  email: z.string().email().toLowerCase(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid email or startup id" },
      { status: 400 }
    );
  }
  const { startupId, email } = parsed.data;

  const supabase = await createSupabaseServerClient();

  // Look up the startup's website to derive its domain
  const { data: startup, error: e1 } = await supabase
    .from("startups")
    .select("id, website, name")
    .eq("id", startupId)
    .single();
  if (e1 || !startup) {
    return NextResponse.json(
      { error: "Startup not found" },
      { status: 404 }
    );
  }

  const domain = (startup.website ?? "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .toLowerCase();
  if (!domain) {
    return NextResponse.json(
      {
        error:
          "This startup has no website on file, so we can't verify you with email-on-domain. Reach out to GOED to claim manually.",
      },
      { status: 400 }
    );
  }

  const emailDomain = email.split("@")[1] ?? "";
  if (emailDomain !== domain) {
    return NextResponse.json(
      {
        error: `Your email must be at @${domain} to verify ownership of ${startup.name}.`,
      },
      { status: 400 }
    );
  }

  // Record the claim request (audit-trail)
  const { error: e2 } = await supabase.from("claim_requests").insert({
    startup_id: startupId,
    requester_email: email,
    requester_domain: emailDomain,
    status: "pending",
  });
  if (e2) {
    return NextResponse.json(
      { error: "Could not record claim request: " + e2.message },
      { status: 500 }
    );
  }

  // Trigger Supabase magic link
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;
  const redirectTo = `${origin}/auth/callback?startup=${startupId}`;
  const { error: e3 } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
  });
  if (e3) {
    return NextResponse.json(
      { error: "Could not send sign-in link: " + e3.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
