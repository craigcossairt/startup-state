import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Lightbulb,
  Rocket,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Nav } from "@/components/nav";

export const dynamic = "force-static";

type Step = {
  title: string;
  description: string;
  href: string;
};

type Stage = {
  id: string;
  label: string;
  cardTitle: string;
  intro: string;
  accent: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  steps: Step[];
};

const STAGES: Stage[] = [
  {
    id: "thinking-of-starting",
    label: "Thinking of starting",
    cardTitle: "Find your big idea + the basics.",
    intro:
      "You're considering a business but haven't committed yet. Validate the spark, learn the rules, talk to people who've done it.",
    accent: "#FFAD00",
    icon: Lightbulb,
    steps: [
      {
        title: "Find your big idea",
        description:
          "Explore how you want to change the world through entrepreneurship.",
        href: "https://startup.utah.gov/find-idea/",
      },
      {
        title: "Important business skills",
        description:
          "Learn critical competencies needed to launch or manage a small business.",
        href: "https://startup.utah.gov/business-skills/",
      },
    ],
  },
  {
    id: "starting",
    label: "Starting my business",
    cardTitle: "Build, register, fund, launch.",
    intro:
      "Time to turn idea into a legal entity with first customers. The biggest stage by step count — most founders spend 12-24 months here.",
    accent: "#13DF81",
    icon: Rocket,
    steps: [
      {
        title: "Business validation",
        description:
          "Test your concept with customers and conduct market research.",
        href: "https://startup.utah.gov/business-validation/",
      },
      {
        title: "Build your product or service",
        description:
          "Develop your offering with available resources and professional contacts.",
        href: "https://startup.utah.gov/build-product/",
      },
      {
        title: "Develop your brand and marketing strategy",
        description:
          "Create brand identity and marketing plans to reach target audiences.",
        href: "https://startup.utah.gov/develop-brand/",
      },
      {
        title: "Write your business plan",
        description:
          "Document goals, market analysis, and success strategies.",
        href: "https://startup.utah.gov/business-plan-step/",
      },
      {
        title: "Registration and licensure",
        description:
          "Complete business registration and obtain necessary legal licenses.",
        href: "https://startup.utah.gov/registration/",
      },
      {
        title: "Establish business operations",
        description:
          "Set up HR, payroll, insurance, and compliance infrastructure.",
        href: "https://startup.utah.gov/business-operations/",
      },
      {
        title: "Obtain funding",
        description:
          "Secure capital through loans, grants, investors, or personal savings.",
        href: "https://startup.utah.gov/fund-small-business/",
      },
      {
        title: "Find office space",
        description:
          "Locate workspace and network with entrepreneurs and professionals.",
        href: "https://startup.utah.gov/find-space/",
      },
      {
        title: "Pay your taxes",
        description:
          "Understand and manage tax obligations for business compliance.",
        href: "https://startup.utah.gov/pay-taxes/",
      },
    ],
  },
  {
    id: "growing",
    label: "Growing my business",
    cardTitle: "Hire, scale, expand, partner.",
    intro:
      "Revenue is consistent, you've found product-market fit, and now you need to scale operations and reach new markets.",
    accent: "#00A24C",
    icon: TrendingUp,
    steps: [
      {
        title: "Join a community",
        description:
          "Connect with entrepreneurs and professional networks for support.",
        href: "https://startup.utah.gov/join-community/",
      },
      {
        title: "Growth-stage funding",
        description:
          "Access investor capital and expansion-focused financing options.",
        href: "https://startup.utah.gov/growth-funding/",
      },
      {
        title: "Strategic planning for growth",
        description:
          "Develop comprehensive strategies to scale your business effectively.",
        href: "https://startup.utah.gov/strategic-planning/",
      },
      {
        title: "Workforce and talent acquisition",
        description:
          "Recruit top talent from Utah's skilled workforce.",
        href: "https://startup.utah.gov/workforce/",
      },
      {
        title: "Obtain government contracts",
        description:
          "Pursue government contract opportunities as revenue sources.",
        href: "https://startup.utah.gov/government-contracts-2/",
      },
      {
        title: "International trade",
        description:
          "Expand globally by exploring overseas revenue and partnerships.",
        href: "https://startup.utah.gov/international-trade-2/",
      },
      {
        title: "Relocate your business to Utah",
        description:
          "Leverage Utah tax incentives and benefits for business relocation.",
        href: "https://startup.utah.gov/relocate-business/",
      },
    ],
  },
  {
    id: "closing",
    label: "Closing or selling",
    cardTitle: "Plan the exit, navigate the close.",
    intro:
      "Whether you're winding down or selling, the procedures matter. Do them right and you preserve relationships, capital, and your future flexibility.",
    accent: "#8E32F5",
    icon: Trophy,
    steps: [
      {
        title: "Close your business",
        description:
          "Learn procedures for winding down operations and moving forward.",
        href: "https://startup.utah.gov/close-business/",
      },
    ],
  },
];

const TOTAL_STEPS = STAGES.reduce((n, s) => n + s.steps.length, 0);

export default function JourneyPage() {
  return (
    <>
      <Nav />
      <main className="flex flex-1 flex-col">
        {/* HERO */}
        <section className="relative isolate overflow-hidden bg-midnight text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.5]"
            style={{
              backgroundImage: "url(/brand/topography-tile.webp)",
              backgroundSize: "auto 100%",
              backgroundRepeat: "repeat",
            }}
          />
          <div className="relative mx-auto max-w-[1200px] px-6 py-20 sm:py-24">
            <p className="eyebrow !text-bright-green !mb-3">
              Entrepreneur journey
            </p>
            <h1 className="h-display text-5xl sm:text-7xl max-w-3xl">
              <span className="serif-italic text-bright-green">{TOTAL_STEPS}</span>{" "}
              steps from idea to exit.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75 leading-relaxed">
              GOEO has codified Utah&apos;s entrepreneur journey into four lifecycle
              stages and {TOTAL_STEPS} concrete steps. Pick where you are; we&apos;ll
              link to the official guidance and recommend matching programs.
            </p>

            {/* Stage jump nav */}
            <ul className="mt-10 flex flex-wrap gap-2">
              {STAGES.map((stage) => {
                const Icon = stage.icon;
                return (
                  <li key={stage.id}>
                    <a
                      href={`#${stage.id}`}
                      className="inline-flex items-center gap-2 h-10 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white/85 hover:bg-white/10 transition-colors"
                    >
                      <Icon
                        className="h-4 w-4"
                        style={{ color: stage.accent }}
                      />
                      {stage.label}
                      <span className="text-white/50">{stage.steps.length}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* STAGES */}
        {STAGES.map((stage, stageIdx) => {
          const Icon = stage.icon;
          return (
            <section
              key={stage.id}
              id={stage.id}
              className={`scroll-mt-20 ${
                stageIdx % 2 === 0 ? "bg-background" : "bg-background-alt"
              } border-b border-border`}
            >
              <div className="mx-auto max-w-[1200px] px-6 py-16">
                <header className="flex items-start gap-4 mb-10 max-w-3xl">
                  <div
                    className="h-12 w-12 rounded-lg grid place-items-center shrink-0"
                    style={{
                      background: `${stage.accent}1f`,
                      color: stage.accent,
                    }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="eyebrow !mb-1">{stage.label}</p>
                    <h2 className="h-display text-3xl sm:text-4xl mb-2">
                      {stage.cardTitle}
                    </h2>
                    <p className="text-foreground-muted leading-relaxed">
                      {stage.intro}
                    </p>
                    <Link
                      href={`/navigator?stage=${stageIfromIdToPersona(stage.id)}`}
                      className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                    >
                      See programs matched to this stage
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </header>

                <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {stage.steps.map((step, idx) => (
                    <li key={step.title}>
                      <a
                        href={step.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block h-full rounded-xl border border-border bg-background p-5 hover:border-primary/40 hover:shadow-md transition-all"
                      >
                        <div className="flex items-baseline justify-between mb-2">
                          <span
                            className="text-[10px] font-extrabold tabular-nums tracking-widest"
                            style={{ color: stage.accent }}
                          >
                            STEP {(idx + 1).toString().padStart(2, "0")}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-foreground-muted group-hover:text-primary transition-colors" />
                        </div>
                        <h3 className="font-display font-extrabold text-lg leading-tight mb-1.5">
                          {step.title}
                        </h3>
                        <p className="text-sm text-foreground-muted leading-snug">
                          {step.description}
                        </p>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}

function stageIfromIdToPersona(id: string): string {
  switch (id) {
    case "thinking-of-starting":
      return "Idea";
    case "starting":
      return "Pre-revenue";
    case "growing":
      return "Scaling";
    case "closing":
      return "Mature";
    default:
      return "Idea";
  }
}
