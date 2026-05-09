"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { matchResources, type Resource } from "@/lib/matching";
import {
  EMPTY_PERSONA,
  paramsToPersona,
  personaToParams,
  type Persona,
  DEMO_PERSONAS,
} from "@/lib/persona";
import { Nav } from "@/components/nav";
import { PersonaSwitcher } from "./persona-switcher";
import { SmartForm } from "./smart-form";
import { ResourceList } from "./resource-list";
import { Button } from "@/components/ui/button";
import { SaveSearchButton } from "@/components/save-search";

type Props = { resources: Resource[] };

export function NavigatorClient({ resources }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Derive persona from URL — single source of truth so persona-switcher
  // and form share state via the router.
  const persona = React.useMemo(
    () => paramsToPersona(searchParams),
    [searchParams]
  );

  const activeDemoId = searchParams.get("demo") ?? undefined;

  const updatePersona = React.useCallback(
    (next: Persona, demoId?: string) => {
      const sp = personaToParams(next);
      if (demoId) sp.set("demo", demoId);
      router.replace(`/navigator?${sp.toString()}`, { scroll: false });
    },
    [router]
  );

  const reset = () => router.replace("/navigator", { scroll: false });

  const scored = React.useMemo(
    () => matchResources(persona, resources),
    [persona, resources]
  );

  // Persist last-used persona for the "welcome back" affordance on landing
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        "startup-state:last-persona",
        JSON.stringify({
          persona,
          demoId: activeDemoId ?? null,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch {
      /* localStorage may be disabled */
    }
  }, [persona, activeDemoId]);

  const personaSummary = React.useMemo(
    () => describePersona(persona),
    [persona]
  );

  // Build a deep-link to the map filtered by the persona
  const mapHref = React.useMemo(() => {
    const sp = new URLSearchParams();
    if (persona.sector !== "Other") sp.set("sector", persona.sector);
    if (persona.region !== "Wasatch Front") sp.set("region", persona.region);
    return `/startups?${sp.toString()}`;
  }, [persona]);

  return (
    <>
      <Nav>
        <PersonaSwitcher
          activeId={activeDemoId}
          onPick={(p, demo) => {
            if (p && demo) updatePersona(p, demo.id);
            else reset();
          }}
        />
      </Nav>

      <main className="mx-auto w-full max-w-[1400px] px-6 py-10 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-10">
        {/* LEFT: smart form */}
        <aside className="lg:sticky lg:top-20 self-start">
          <div className="rounded-2xl border border-border bg-background p-6">
            <SmartForm
              value={persona}
              onChange={(p) => updatePersona(p)}
              onReset={reset}
            />
          </div>
        </aside>

        {/* RIGHT: results */}
        <section className="space-y-6 min-w-0">
          <div className="space-y-2">
            <p className="eyebrow !mb-0">Recommended for you</p>
            <h1 className="h-display text-3xl sm:text-4xl">
              {activeDemoId
                ? `Results as ${
                    DEMO_PERSONAS.find((d) => d.id === activeDemoId)?.name
                  }`
                : "Personalized resources"}
            </h1>
            <p className="serif-italic text-foreground-muted text-base sm:text-lg leading-relaxed max-w-2xl">
              {personaSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={mapHref}>
                View matching startups on the map
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <SaveSearchButton
              scope="navigator"
              defaultLabel={
                activeDemoId
                  ? `Resources for ${
                      DEMO_PERSONAS.find((d) => d.id === activeDemoId)?.name
                    }`
                  : `${persona.stage} · ${persona.goal}`
              }
              filter={{ persona }}
            />
          </div>

          <ResourceList scored={scored} />
        </section>
      </main>
    </>
  );
}

function describePersona(p: Persona): string {
  const bits: string[] = [];
  bits.push(`A ${p.stage.toLowerCase()}-stage`);
  if (p.sector !== "Other") bits.push(`${p.sector.toLowerCase()}`);
  bits.push("founder");
  if (p.region !== "Wasatch Front") bits.push(`in ${p.region}`);
  if (p.communities.length > 0) bits.push(`(${p.communities.join(", ")})`);
  bits.push(`focused on ${p.goal.toLowerCase()}.`);
  return bits.join(" ");
}

void EMPTY_PERSONA; // keep barrel import hot
