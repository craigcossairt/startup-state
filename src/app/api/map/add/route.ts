import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { ALL_REGIONS, ALL_SECTORS, ALL_STAGES } from "@/lib/startup";

export const runtime = "nodejs";

const Body = z.object({
  name: z.string().min(2).max(120),
  website: z.string().min(3).max(200),
  description: z.string().max(2000).optional().default(""),
  sector: z.string().refine((v) => (ALL_SECTORS as readonly string[]).includes(v)),
  stage: z.string().refine((v) => (ALL_STAGES as readonly string[]).includes(v)),
  region: z.string().refine((v) => (ALL_REGIONS as readonly string[]).includes(v)),
  city: z.string().max(120).optional().default(""),
  full_address: z.string().max(300).optional().default(""),
  submitter_email: z.string().email(),
});

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
}

const UTAH_CITY_COORDS: Record<string, [number, number]> = {
  "Salt Lake City": [40.7608, -111.891],
  Lehi: [40.3916, -111.8508],
  Provo: [40.2338, -111.6585],
  Ogden: [41.223, -111.9738],
  "St. George": [37.0965, -113.5684],
  Logan: [41.737, -111.8338],
};

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid form: " + parsed.error.issues.map((i) => i.message).join("; ") },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const supabase = createSupabaseServiceClient();

  // Pick centroid by city; fall back to Utah center.
  const coord: [number, number] = data.city && UTAH_CITY_COORDS[data.city]
    ? UTAH_CITY_COORDS[data.city]
    : [39.6, -111.5];
  const dLat = ((data.name.charCodeAt(0) % 24) - 12) / 1500;
  const dLng = ((data.name.charCodeAt(data.name.length - 1) % 24) - 12) / 1500;

  const { error } = await supabase.from("startups").insert({
    slug: `${slugify(data.name)}-${Date.now().toString(36)}`,
    name: data.name,
    website: data.website || null,
    description: data.description || null,
    full_address: data.full_address || null,
    city: data.city || null,
    region: data.region,
    lat: coord[0] + dLat,
    lng: coord[1] + dLng,
    sector: data.sector,
    stage: data.stage,
    employees_bucket: "Undisclosed",
    revenue_bucket: "Undisclosed",
    is_hiring: false,
    status: "pending",
  });

  if (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not record submission: " + error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
