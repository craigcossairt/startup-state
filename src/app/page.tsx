import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Compass,
  Lightbulb,
  Map as MapIcon,
  Rocket,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Nav } from "@/components/nav";
import { DEMO_PERSONAS, personaToParams } from "@/lib/persona";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function getCounts() {
  const supabase = await createSupabaseServerClient();
  const [r, s, hiring] = await Promise.all([
    supabase.from("resources").select("*", { count: "exact", head: true }),
    supabase.from("startups").select("*", { count: "exact", head: true }),
    supabase
      .from("startups")
      .select("*", { count: "exact", head: true })
      .eq("is_hiring", true),
  ]);
  return {
    resources: r.count ?? 213,
    startups: s.count ?? 220,
    hiring: hiring.count ?? 30,
  };
}

const JOURNEY_STAGES = [
  {
    id: "thinking",
    title: "Thinking of starting",
    desc: "Validate the idea, learn the basics, find a community.",
    persona: { stage: "Idea" as const, goal: "Just exploring" as const },
    icon: Lightbulb,
    accent: "#FFAD00",
  },
  {
    id: "starting",
    title: "Starting my business",
    desc: "Form the entity, build the product, land first customers.",
    persona: { stage: "Pre-revenue" as const, goal: "Get first customers" as const },
    icon: Rocket,
    accent: "#13DF81",
  },
  {
    id: "growing",
    title: "Growing my business",
    desc: "Raise capital, hire, scale operations, expand.",
    persona: { stage: "Scaling" as const, goal: "Find funding" as const },
    icon: TrendingUp,
    accent: "#00A24C",
  },
  {
    id: "closing",
    title: "Closing or selling",
    desc: "Plan the exit, navigate tax and legal, find a buyer.",
    persona: { stage: "Mature" as const, goal: "Just exploring" as const },
    icon: Trophy,
    accent: "#8E32F5",
  },
] as const;

export default async function HomePage() {
  const { resources, startups, hiring } = await getCounts();
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col">
        {/* HERO ============================================== */}
        <section className="relative isolate overflow-hidden bg-midnight text-white">
          {/* Topographic tile, full width, low opacity */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.55]"
            style={{
              backgroundImage: "url(/brand/topography-tile.webp)",
              backgroundSize: "auto 100%",
              backgroundRepeat: "repeat",
            }}
          />
          {/* Soft green glow at top */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80%] bg-[radial-gradient(ellipse_at_top_left,rgba(0,162,76,0.30),transparent_55%)]"
          />

          <div className="relative mx-auto max-w-[1200px] px-6 pt-20 pb-28 sm:pt-32 sm:pb-32">
            <p className="eyebrow !text-white/60 mb-6">
              Utah · Governor&apos;s Office of Economic Opportunity
            </p>
            <h1 className="h-display text-5xl sm:text-6xl lg:text-7xl max-w-4xl text-white">
              Find what you need to build a Utah startup
              <span className="serif-italic text-bright-green"> in under two minutes.</span>
            </h1>
            <p className="mt-8 max-w-2xl text-lg text-white/75 leading-relaxed">
              A personalized guide to the state&apos;s {resources}+ founder programs — and the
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
              <Button asChild size="lg" variant="outline" className="!bg-white/5 !border-white/20 !text-white hover:!bg-white/10">
                <Link href="/map">
                  <MapIcon className="h-4 w-4" />
                  I&apos;m an investor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="!bg-white/5 !border-white/20 !text-white hover:!bg-white/10">
                <Link href="/talent">
                  <Users className="h-4 w-4" />
                  I&apos;m looking for work
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* WalletHub credibility callout */}
            <div className="mt-12 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white/80 backdrop-blur">
              <Trophy className="h-3.5 w-3.5 text-bright-green" />
              <span>
                <span className="font-bold text-white">#1</span> best state to start a business
                <span className="opacity-60"> · WalletHub, January 2023</span>
              </span>
            </div>

            {/* STAT STRIP */}
            <dl className="mt-16 grid grid-cols-3 gap-6 sm:gap-12 max-w-2xl border-t border-white/10 pt-8">
              <Stat label="Resources" value={resources} />
              <Stat label="Startups" value={startups} />
              <Stat label="Currently hiring" value={hiring} />
            </dl>
          </div>
        </section>

        {/* FOUNDER JOURNEY (W2) =============================== */}
        <section className="border-y border-border">
          <div className="mx-auto max-w-[1200px] px-6 py-20">
            <div className="max-w-3xl mb-12">
              <p className="eyebrow !mb-2">Where are you in the journey?</p>
              <h2 className="h-display text-4xl sm:text-5xl">
                Resources for every stage of building a Utah company.
              </h2>
              <p className="mt-3 text-foreground-muted">
                The state organizes its support around four lifecycle moments. Start
                from yours.
              </p>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {JOURNEY_STAGES.map((stage) => {
                const sp = new URLSearchParams();
                sp.set("stage", stage.persona.stage);
                sp.set("goal", stage.persona.goal);
                const Icon = stage.icon;
                return (
                  <li key={stage.id}>
                    <Link
                      href={`/navigator?${sp.toString()}`}
                      className="group block h-full rounded-2xl border border-border bg-background p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:-translate-y-0.5"
                    >
                      <div
                        className="h-10 w-10 rounded-lg grid place-items-center mb-5"
                        style={{
                          background: `${stage.accent}1f`,
                          color: stage.accent,
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-display font-extrabold text-xl tracking-tight mb-2">
                        {stage.title}
                      </h3>
                      <p className="text-sm text-foreground-muted leading-relaxed mb-6">
                        {stage.desc}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        Recommended resources
                        <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* DEMO PERSONAS =================================== */}
        <section className="bg-background-alt border-b border-border">
          <div className="mx-auto max-w-[1200px] px-6 py-20">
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

        {/* WHY UTAH (Arches photo + value props) ============== */}
        <section className="relative isolate overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <Image
              src="/brand/cover-night-arches.webp"
              alt=""
              fill
              priority={false}
              className="object-cover opacity-95"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/85 to-midnight/40" />
          </div>

          <div className="relative mx-auto max-w-[1200px] px-6 py-24 text-white">
            <div className="max-w-2xl">
              <p className="eyebrow !text-bright-green !mb-3">Why Utah?</p>
              <h2 className="h-display text-4xl sm:text-5xl mb-6">
                The country&apos;s fastest-growing state — and the most accessible startup ecosystem in the West.
              </h2>
              <p className="text-lg text-white/80 leading-relaxed">
                Pro-business policy. A talent pipeline rooted in three universities and the federal government&apos;s testbeds. Cost-of-living that lets seed-stage runway last twice as long as the Bay.
              </p>
            </div>

            <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl">
              <ValueCard
                icon={<Sparkles className="h-5 w-5" />}
                title="Personalized."
                body="Five questions, instant matches. Ask the assistant follow-ups; it cites only programs we surfaced."
              />
              <ValueCard
                icon={<MapIcon className="h-5 w-5" />}
                title="Investor-grade map."
                body="Every Utah startup we track on one beautiful, filterable view. Built for projection."
              />
              <ValueCard
                icon={<Users className="h-5 w-5" />}
                title="Owned by founders."
                body="Companies claim listings via magic-link to their company-domain email. Audit-logged."
              />
            </div>
          </div>
        </section>

        {/* FOOTER =========================================== */}
        <footer className="border-t border-border bg-background-alt">
          <div className="mx-auto max-w-[1200px] px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-foreground-muted">
            <p>
              Built for the AI Builder Day bounty · Submission for the Utah
              Governor&apos;s Office of Economic Opportunity.
            </p>
            <div className="flex items-center gap-4 flex-wrap">
              <Link href="/navigator" className="hover:text-foreground">Navigator</Link>
              <Link href="/map" className="hover:text-foreground">Map</Link>
              <Link href="/talent" className="hover:text-foreground">Talent</Link>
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
      <dt className="eyebrow !mb-1.5 !text-[0.6rem] !text-white/60">{label}</dt>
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
    <article>
      <div className="h-9 w-9 rounded-md bg-bright-green/15 text-bright-green grid place-items-center mb-3">
        {icon}
      </div>
      <h3 className="font-display font-extrabold text-lg tracking-tight mb-1.5 text-white">
        {title}
      </h3>
      <p className="text-sm text-white/70 leading-relaxed">{body}</p>
    </article>
  );
}
