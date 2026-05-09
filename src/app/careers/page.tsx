import Link from "next/link";
import { ArrowRight, Briefcase, MapPin } from "lucide-react";
import { Nav } from "@/components/nav";
import { Badge } from "@/components/ui/badge";
import { CompanyLogo } from "@/components/company-logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ALL_REGIONS,
  ALL_SECTORS,
  SECTOR_COLORS,
  SECTOR_LABEL,
  STAGE_LABEL,
  type Startup,
  type SectorEnum,
} from "@/lib/startup";
import { TalentFilters } from "@/components/talent/talent-filters";

export const dynamic = "force-dynamic";

async function fetchHiring(): Promise<Startup[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("startups")
    .select(
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, og_image_url"
    )
    .eq("is_hiring", true)
    .order("name");
  return (data ?? []) as Startup[];
}

type Props = { searchParams: Promise<{ sector?: string | string[]; region?: string | string[] }> };

export default async function TalentPage({ searchParams }: Props) {
  const sp = await searchParams;
  const sectorFilter = new Set<SectorEnum>(
    (Array.isArray(sp.sector) ? sp.sector : sp.sector ? [sp.sector] : []).filter(
      (s): s is SectorEnum => (ALL_SECTORS as readonly string[]).includes(s)
    )
  );
  const regionFilter = new Set<string>(
    (Array.isArray(sp.region) ? sp.region : sp.region ? [sp.region] : []).filter(
      (r) => (ALL_REGIONS as readonly string[]).includes(r)
    )
  );

  const all = await fetchHiring();
  const filtered = all.filter((s) => {
    if (sectorFilter.size && !sectorFilter.has(s.sector)) return false;
    if (regionFilter.size && (!s.region || !regionFilter.has(s.region))) return false;
    return true;
  });

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-[1200px] px-6 py-12 space-y-10">
        <header className="space-y-3">
          <p className="eyebrow !mb-0">For job seekers</p>
          <h1 className="h-display text-4xl sm:text-5xl">
            <span className="text-foreground">Utah startups that are</span>{" "}
            <span className="serif-italic text-primary">hiring right now.</span>
          </h1>
          <p className="text-foreground-muted text-lg max-w-2xl">
            {all.length} companies have flagged themselves as actively hiring. Filter
            by what you do; click a company to see their open roles.
          </p>
        </header>

        <TalentFilters
          activeSectors={Array.from(sectorFilter)}
          activeRegions={Array.from(regionFilter)}
          shown={filtered.length}
          total={all.length}
        />

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-background-alt p-10 text-center text-foreground-muted">
            No companies match those filters.
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((s) => (
              <li key={s.id}>
                <Card s={s} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function Card({ s }: { s: Startup }) {
  const careersHref =
    s.careers_url ?? (s.website ? `${withProto(s.website)}/careers` : null);
  return (
    <article className="group h-full rounded-xl border border-border bg-background p-5 transition-all hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5">
      <div className="flex items-start gap-3 mb-4">
        <CompanyLogo
          website={s.website}
          name={s.name}
          color={SECTOR_COLORS[s.sector]}
          className="h-12 w-12"
          square
        />
        <div className="min-w-0">
          <h3 className="font-display font-extrabold text-base leading-tight truncate">
            {s.name}
          </h3>
          {s.city && (
            <p className="text-xs text-foreground-muted flex items-center gap-1 mt-0.5">
              <MapPin className="h-3 w-3" />
              {s.city}
              {s.region && <span className="opacity-70">· {s.region}</span>}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        <Badge
          className="rounded-full"
          style={{
            background: `${SECTOR_COLORS[s.sector]}1a`,
            borderColor: `${SECTOR_COLORS[s.sector]}55`,
          }}
        >
          {SECTOR_LABEL[s.sector]}
        </Badge>
        {s.stage && (
          <Badge className="rounded-full">{STAGE_LABEL[s.stage]}</Badge>
        )}
        <Badge variant="outline" className="rounded-full">
          {s.employees_bucket}
        </Badge>
      </div>

      {s.description && (
        <p className="text-sm text-foreground-muted leading-snug mb-4 line-clamp-3">
          {s.description}
        </p>
      )}

      <div className="flex items-center justify-between text-xs">
        {careersHref ? (
          <a
            href={careersHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <Briefcase className="h-3 w-3" />
            View open roles
          </a>
        ) : (
          <span className="text-foreground-muted italic">No careers link yet.</span>
        )}
        <Link
          href={`/startups?startup=${s.id}`}
          className="inline-flex items-center gap-0.5 text-foreground-muted group-hover:text-primary transition-colors"
        >
          Map view
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}

function withProto(s: string): string {
  return s.startsWith("http") ? s : `https://${s}`;
}
