import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const Body = z.object({
  email: z.string().email().toLowerCase(),
  scope: z.enum(["navigator", "map", "talent"]),
  label: z.string().min(1).max(120),
  filter_json: z.record(z.string(), z.any()),
  cadence: z.enum(["daily", "weekly"]).default("weekly"),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid: " + parsed.error.issues.map((i) => i.message).join("; ") },
      { status: 400 }
    );
  }
  const supabase = await createSupabaseServerClient();
  const ip =
    req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? null;

  const { data, error } = await supabase
    .from("saved_searches")
    .insert({ ...parsed.data, ip_address: ip })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id });
}
