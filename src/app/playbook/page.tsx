/**
 * /playbook — landing
 *
 * Header + persona bar + 4 stage cards. Each card links to the stage hub.
 * Returning visitors with progress see a "Resume where you left off" panel.
 */
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { claudeEnabled } from "@/lib/claude";
import { PersonaBar } from "@/components/playbook/persona-bar";
import { ResumeBanner } from "@/components/playbook/resume-banner";
import { StageCardLink } from "@/components/playbook/stage-card-link";
import { PersonalizedRoadmap } from "@/components/playbook/personalized-roadmap";
import { fetchAllCanonicalSteps } from "@/lib/playbook";
import { STAGE_CARDS } from "@/lib/playbook";

export const dynamic = "force-dynamic";

export default async function PlaybookLandingPage() {
  const steps = await fetchAllCanonicalSteps();
  const stepsByStage = new Map<string, number>();
  for (const s of steps) {
    stepsByStage.set(s.stage, (stepsByStage.get(s.stage) ?? 0) + 1);
  }
  const totalSteps = steps.length;

  return (
    <>
      <Nav />
      <Suspense fallback={null}>
        <PersonaBar canInfer={claudeEnabled()} />
      </Suspense>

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
              The Utah Startup Playbook
            </p>
            <h1 className="h-display text-5xl sm:text-7xl max-w-3xl">
              <span className="serif-italic text-bright-green">{totalSteps}</span> steps,{" "}
              <span className="serif-italic text-bright-green">written for you.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75 leading-relaxed">
              GOEO has codified Utah&apos;s entrepreneur journey into four
              lifecycle stages and{" "}
              {`${totalSteps} concrete steps`}. Choose your stage to see what
              to do next. Set a profile to find programs that fit your business.
            </p>

            <Suspense fallback={null}>
              <ResumeBanner />
            </Suspense>
          </div>
        </section>

        {/* STAGE CARDS */}
        <section className="bg-background border-b border-border">
          <div className="mx-auto max-w-[1200px] px-6 py-16">
            <p className="eyebrow !mb-3">Choose your stage</p>
            <h2 className="h-display text-3xl sm:text-4xl mb-10 max-w-2xl">
              Where are you on your{" "}
              <span className="serif-italic text-primary">path?</span>
            </h2>

            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STAGE_CARDS.map((sc) => (
                <li key={sc.slug}>
                  <StageCardLink
                    slug={sc.slug}
                    label={sc.label}
                    shortLabel={sc.shortLabel}
                    accent={sc.accent}
                    stepCount={stepsByStage.get(sc.slug) ?? 0}
                  />
                </li>
              ))}
            </ul>

            <p className="mt-10 text-sm text-foreground-muted max-w-2xl leading-relaxed">
              Each step includes guidance from GOEO and links to relevant Utah programs.
            </p>
          </div>
        </section>

        {/* PERSONALIZED ROADMAP — only renders when persona is set;
            generates on first visit, hits cache thereafter. */}
        <Suspense fallback={null}>
          <PersonalizedRoadmap />
        </Suspense>
      </main>
    </>
  );
}
