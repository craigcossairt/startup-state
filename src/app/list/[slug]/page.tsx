import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Briefcase, Globe } from "lucide-react";
import { Nav } from "@/components/nav";
import { Badge } from "@/components/ui/badge";
import { CompanyLogo } from "@/components/company-logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  SECTOR_COLORS,
  SECTOR_LABEL,
  STAGE_LABEL,
  type SectorEnum,
  type StageEnum,
  type Startup,
} from "@/lib/startup";

export const dynamic = "force-dynamic";

type FilterShape = {
  sectors?: SectorEnum[];
  stages?: StageEnum[];
  regions?: NonNullable<Startup["region"]>[];
  hiringOnly?: boolean;
};

type OutreachList = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  audience: string | null;
  filter_json: FilterShape;
  pinned_startup_ids: string[] | null;
  created_at: string;
};

async function fetchList(slug: string) {
  const supabase = await createSupabaseServerClient();
  const { data: list } = await supabase
    .from("outreach_lists")
    .select("*")
    .eq("slug", slug)
    .single();
  if (!list) return null;
  const filter = (list.filter_json ?? {}) as FilterShape;

  let q = supabase
    .from("startups")
    .select(
      "id, slug, name, website, linkedin_url, description, full_address, city, region, lat, lng, sector, stage, employees_bucket, revenue_bucket, founding_year, is_hiring, careers_url, logo_url, og_image_url"
    )
    .eq("status", "published");

  if (filter.sectors?.length) q = q.in("sector", filter.sectors);
  if (filter.stages?.length) q = q.in("stage", filter.stages);
  if (filter.regions?.length) q = q.in("region", filter.regions);
  if (filter.hiringOnly) q = q.eq("is_hiring", true);

  const { data: startups } = await q.limit(60);
  return {
    list: list as OutreachList,
    startups: (startups ?? []) as Startup[],
  };
}

type Props = { params: Promise<{ slug: string }> };

export default async function OutreachListPage({ params }: Props) {
  const { slug } = await params;
  const result = await fetchList(slug);
  if (!result) notFound();
  const { list, startups } = result;

  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col">
        {/* HERO */}
        <section className="relative isolate overflow-hidden bg-midnight text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.45]"
            style={{
              backgroundImage: "url(/brand/topography-tile.webp)",
              backgroundSize: "auto 100%",
              backgroundRepeat: "repeat",
            }}
          />
          <div className="relative mx-auto max-w-[1200px] px-6 py-16 sm:py-20">
            <p className="eyebrow !text-bright-green !mb-3">
              Curated for {list.audience ?? "investors + partners"}
            </p>
            <h1 className="h-display text-4xl sm:text-6xl max-w-4xl">{list.title}</h1>
            {list.subtitle && (
              <p className="mt-5 max-w-3xl text-lg text-white/75 leading-relaxed">
                {list.subtitle}
              </p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-white/60">
              <span>
                <span className="font-bold text-white">{startups.length}</span>{" "}
                companies
              </span>
              <span className="opacity-50">·</span>
              <span>Curated by Utah GOEO</span>
              <span className="opacity-50">·</span>
              <span>{new Date(list.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </section>

        {/* GRID */}
        <section className="mx-auto max-w-[1200px] px-6 py-12">
          {startups.length === 0 ? (
            <p className="text-foreground-muted py-10 text-center">
              No companies match this list&apos;s criteria yet.
            </p>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 counter-reset-rank">
              {startups.map((s, i) => (
                <li
                  key={s.id}
                  className="group h-full rounded-xl border border-border bg-background p-5 hover:border-primary/40 hover:shadow-md transition-all relative"
                >
                  <span className="absolute top-3 right-3 text-[10px] tabular-nums font-mono text-foreground-muted">
                    #{String(i + 1).padStart(2, "0")}
                  </span>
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
                        <p className="text-xs text-foreground-muted mt-0.5">
                          {s.city}
                          {s.region && (
                            <span className="opacity-70"> · {s.region}</span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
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
                    {s.is_hiring && (
                      <Badge variant="primary" className="rounded-full">
                        <Briefcase className="h-3 w-3 mr-1" />
                        Hiring
                      </Badge>
                    )}
                  </div>

                  {s.description && (
                    <p className="text-sm text-foreground-muted leading-snug mb-3 line-clamp-3">
                      {s.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    {s.website ? (
                      <a
                        href={s.website.startsWith("http") ? s.website : `https://${s.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                      >
                        <Globe className="h-3 w-3" />
                        {s.website
                          .replace(/^https?:\/\//, "")
                          .replace(/^www\./, "")
                          .split("/")[0]}
                      </a>
                    ) : (
                      <span />
                    )}
                    <Link
                      href={`/startups?startup=${s.id}`}
                      className="inline-flex items-center gap-0.5 text-foreground-muted hover:text-primary"
                    >
                      Map
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* CTA strip */}
        <section className="mx-auto max-w-[1200px] px-6 pb-16">
          <div className="rounded-2xl border border-border bg-background-alt p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 justify-between">
            <div>
              <p className="eyebrow !mb-2">Want to talk to GOEO?</p>
              <h2 className="font-display font-extrabold text-xl mb-1">
                Schedule a meeting with the Utah Governor&apos;s Office.
              </h2>
              <p className="text-sm text-foreground-muted max-w-xl">
                We can introduce you to founders on this list, organize site
                visits, and help you understand Utah&apos;s incentives for
                relocating or scaling here.
              </p>
            </div>
            <a
              href="mailto:business@utah.gov?subject=Following up on Startup State outreach list"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-primary text-white font-semibold hover:bg-primary-hover transition-colors shrink-0"
            >
              business@utah.gov
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
