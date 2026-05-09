import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Compass,
  Globe,
  Landmark,
  Lightbulb,
  Map as MapIcon,
  Rocket,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Nav } from "@/components/nav";
import { WelcomeBack } from "@/components/welcome-back";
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
    id: "thinking-of-starting",
    title: "Thinking of starting",
    desc: "Validate the idea, learn the basics, find a community.",
    steps: 2,
    persona: { stage: "Idea" as const, goal: "Just exploring" as const },
    icon: Lightbulb,
    accent: "#FFAD00",
  },
  {
    id: "starting",
    title: "Starting my business",
    desc: "Form the entity, build the product, land first customers.",
    steps: 9,
    persona: { stage: "Pre-revenue" as const, goal: "Get first customers" as const },
    icon: Rocket,
    accent: "#13DF81",
  },
  {
    id: "growing",
    title: "Growing my business",
    desc: "Raise capital, hire, scale operations, expand.",
    steps: 7,
    persona: { stage: "Scaling" as const, goal: "Find funding" as const },
    icon: TrendingUp,
    accent: "#00A24C",
  },
  {
    id: "closing",
    title: "Closing or selling",
    desc: "Plan the exit, navigate tax and legal, find a buyer.",
    steps: 1,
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
      <WelcomeBack />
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
                <Link href="/startups">
                  <MapIcon className="h-4 w-4" />
                  I&apos;m an investor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="!bg-white/5 !border-white/20 !text-white hover:!bg-white/10">
                <Link href="/careers">
                  <Users className="h-4 w-4" />
                  I&apos;m looking for work
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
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
                const Icon = stage.icon;
                return (
                  <li key={stage.id}>
                    <Link
                      href={`/journey#${stage.id}`}
                      className="group block h-full rounded-2xl border border-border bg-background p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:-translate-y-0.5"
                    >
                      <div className="flex items-start justify-between mb-5">
                        <div
                          className="h-10 w-10 rounded-lg grid place-items-center"
                          style={{
                            background: `${stage.accent}1f`,
                            color: stage.accent,
                          }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span
                          className="text-[10px] font-extrabold tabular-nums tracking-widest"
                          style={{ color: stage.accent }}
                        >
                          {stage.steps} STEP{stage.steps === 1 ? "" : "S"}
                        </span>
                      </div>
                      <h3 className="font-display font-extrabold text-xl tracking-tight mb-2">
                        {stage.title}
                      </h3>
                      <p className="text-sm text-foreground-muted leading-relaxed mb-6">
                        {stage.desc}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                        See the {stage.steps}-step playbook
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

        {/* WHY UTAH ============================================== */}
        <section className="relative isolate overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <Image
              src="/brand/cover-night-arches.webp"
              alt=""
              fill
              priority={false}
              className="object-cover"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/85 to-midnight/40" />
          </div>

          <div className="relative mx-auto max-w-[1200px] px-6 py-24 text-white">
            <div className="max-w-2xl">
              <p className="eyebrow !text-bright-green !mb-3">Why Utah?</p>
              <h2 className="h-display text-4xl sm:text-5xl mb-6">
                The country&apos;s fastest-growing state has set a new global standard for innovation and entrepreneurship.
              </h2>
              <p className="text-lg text-white/80 leading-relaxed">
                The Startup State Initiative unifies the ecosystem, simplifies access
                to programs, and makes Utah the most accessible place in the West to
                build a company &mdash; from ideation to scale to exit.
              </p>
            </div>

            {/* Hero credibility callout — moved out of the hero per direction */}
            <div className="mt-10 inline-flex items-center gap-3 rounded-full border border-bright-green/40 bg-bright-green/10 px-4 py-2.5 text-sm text-white backdrop-blur">
              <Trophy className="h-4 w-4 text-bright-green" />
              <span>
                <span className="font-extrabold">#1</span> best state to start a business
                <span className="opacity-70"> &middot; WalletHub, Jan 2023</span>
              </span>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl">
              <WhyCard
                icon={<Landmark className="h-5 w-5" />}
                eyebrow="Policy"
                title="Pro-business at every level."
                body="Active deregulation and the lowest combined tax burden in the Mountain West, backed by a state government that wants you to succeed."
              />
              <WhyCard
                icon={<Users className="h-5 w-5" />}
                eyebrow="Talent"
                title="Three-university talent pipe."
                body="The University of Utah, BYU, and Utah State graduate ~36,000 students yearly into a state already running tight on engineers."
              />
              <WhyCard
                icon={<TrendingUp className="h-5 w-5" />}
                eyebrow="Capital"
                title="2&times; Bay Area runway."
                body="Cost-of-living + office rents that let seed-stage capital go twice as far as San Francisco. Same talent quality, half the burn rate."
              />
              <WhyCard
                icon={<Globe className="h-5 w-5" />}
                eyebrow="Access"
                title="Built for international scale."
                body="Strategic location for North American distribution, Salt Lake City International as a hub, and a state-led international trade program."
              />
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-3">
              <Button asChild variant="primary" size="md">
                <Link href="/navigator">
                  Find your matching programs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="md"
                className="!bg-white/5 !border-white/20 !text-white hover:!bg-white/15"
              >
                <a
                  href="https://startup.utah.gov/why-utah/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read the full mission ↗
                </a>
              </Button>
            </div>
          </div>
        </section>

      </main>
    </>
  );
}

function WhyCard({
  icon,
  eyebrow,
  title,
  body,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-xl border border-white/15 bg-white/5 backdrop-blur p-5">
      <div className="h-9 w-9 rounded-md bg-bright-green/15 text-bright-green grid place-items-center mb-3">
        {icon}
      </div>
      <p className="eyebrow !text-bright-green !mb-1.5 !text-[0.6rem]">{eyebrow}</p>
      <h3 className="font-display font-extrabold text-lg tracking-tight mb-2 text-white">
        {title}
      </h3>
      <p className="text-sm text-white/75 leading-relaxed">{body}</p>
    </article>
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

