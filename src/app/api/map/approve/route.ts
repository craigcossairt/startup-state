import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const Body = z.object({
  startupId: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { startupId, action } = parsed.data;

  const supabase = createSupabaseServiceClient();
  const newStatus = action === "approve" ? "published" : "draft";

  const { error } = await supabase
    .from("startups")
    .update({ status: newStatus })
    .eq("id", startupId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: newStatus });
}
