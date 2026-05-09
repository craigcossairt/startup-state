import Link from "next/link";
import { ArrowRight, Compass, Map as MapIcon, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Nav } from "@/components/nav";
import { DEMO_PERSONAS, personaToParams } from "@/lib/persona";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function getCounts() {
  const supabase = await createSupabaseServerClient();
  const [r, s] = await Promise.all([
    supabase.from("resources").select("*", { count: "exact", head: true }),
    supabase.from("startups").select("*", { count: "exact", head: true }),
  ]);
  return {
    resources: r.count ?? 213,
    startups: s.count ?? 220,
  };
}

export default async function HomePage() {
  const { resources, startups } = await getCounts();
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col">
        {/* HERO */}
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(0,162,76,0.10),transparent_55%)]"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-border to-transparent"
          />

          <div className="mx-auto max-w-[1200px] px-6 pt-20 pb-24 sm:pt-32 sm:pb-32">
            <p className="eyebrow mb-6">Utah · Governor&apos;s Office of Economic Opportunity</p>
            <h1 className="h-display text-5xl sm:text-6xl lg:text-7xl max-w-4xl">
              Find what you need to build a Utah startup
              <span className="serif-italic text-primary"> in under two minutes.</span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg text-foreground-muted leading-relaxed">
              A personalized guide to the state&apos;s 200+ founder programs — and the
              investor-ready map of Utah&apos;s startup ecosystem.
            </p>

            <div className="mt-12 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button asChild size="lg">
                <Link href="/navigator">
                  <Compass className="h-4 w-4" />
                  I&apos;m a founder
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="dark">
                <Link href="/map">
                  <MapIcon className="h-4 w-4" />
                  I&apos;m an investor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* STAT STRIP */}
            <dl className="mt-20 grid grid-cols-3 gap-6 sm:gap-12 max-w-2xl border-t border-border pt-8">
              <Stat label="Resources" value={resources} />
              <Stat label="Startups" value={startups} />
              <Stat label="Tested personas" value={DEMO_PERSONAS.length} />
            </dl>
          </div>
        </section>

        {/* DEMO PERSONAS */}
        <section className="bg-background-alt border-y border-border">
          <div className="mx-auto max-w-[1200px] px-6 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <p className="eyebrow !mb-2">Don&apos;t want to fill in a form?</p>
                <h2 className="h-display text-3xl">Browse as one of six tested founder profiles.</h2>
                <p className="mt-2 text-foreground-muted max-w-xl">
                  GOED defined six real-world personas. Each one surfaces meaningfully
                  different resources — see for yourself.
                </p>
              </div>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DEMO_PERSONAS.map((p) => {
                const sp = personaToParams(p.persona);
                sp.set("demo", p.id);
                return (
                  <li key={p.id}>
                    <Link
                      href={`/navigator?${sp.toString()}`}
                      className="group block rounded-xl border border-border bg-background p-5 hover:border-primary/40 hover:shadow-md transition-all"
                    >
                      <div className="flex items-baseline justify-between mb-1.5">
                        <span className="font-display font-extrabold text-lg">
                          {p.name}
                        </span>
                        <span className="text-[10px] text-foreground-muted">
                          {p.age} · {p.city}
                        </span>
                      </div>
                      <p className="text-sm text-foreground-muted leading-snug">
                        {p.oneLiner}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs text-primary font-semibold">
                        See {p.name}&apos;s recommended resources
                        <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* THREE-COLUMN VALUE PROPS */}
        <section className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <ValueCard
              icon={<Sparkles className="h-5 w-5 text-primary" />}
              title="Resources, personalized."
              body="Tell us where you are. We pick the programs that match your stage, sector, region, and identity. Ask the assistant follow-up questions; it cites the actual programs we surfaced."
            />
            <ValueCard
              icon={<MapIcon className="h-5 w-5 text-primary" />}
              title="The investor-grade map."
              body="Every Utah startup we track, on one beautiful Mapbox view. Filter by sector, stage, revenue, and hiring status — perfect for international investors evaluating the ecosystem."
            />
            <ValueCard
              icon={<Users className="h-5 w-5 text-primary" />}
              title="Owned by the founders."
              body="Companies claim their listings with a magic link to their company-domain email. Every change is recorded in a tamper-evident audit log accessible to GOED."
            />
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-border bg-background-alt mt-auto">
          <div className="mx-auto max-w-[1200px] px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-foreground-muted">
            <p>
              Built for the AI Builder Day bounty · Submission for the Utah
              Governor&apos;s Office of Economic Opportunity.
            </p>
            <div className="flex items-center gap-4">
              <Link href="/navigator" className="hover:text-foreground">Navigator</Link>
              <Link href="/map" className="hover:text-foreground">Map</Link>
              <Link href="/admin" className="hover:text-foreground">GOED admin</Link>
              <a
                href="https://startup.utah.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                startup.utah.gov ↗
              </a>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="eyebrow !mb-1.5 !text-[0.65rem]">{label}</dt>
      <dd className="h-display text-4xl sm:text-5xl tabular-nums">{value}</dd>
    </div>
  );
}

function ValueCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-xl border border-border bg-background p-6 transition-colors hover:border-primary/30">
      <div className="h-9 w-9 rounded-md bg-accent-soft/50 grid place-items-center mb-4">
        {icon}
      </div>
      <h3 className="font-display font-extrabold text-xl tracking-tight mb-2">
        {title}
      </h3>
      <p className="text-sm text-foreground-muted leading-relaxed">{body}</p>
    </article>
  );
}
