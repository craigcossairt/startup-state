/**
 * /resources — the full GOEO program directory.
 *
 * Persona bar at top (shared with /playbook), then a filterable +
 * persona-sorted directory of all 213 GOEO programs. The Navigator
 * FAB is the conversational layer above this — open it on any card to
 * dig deeper or get tailored advice.
 *
 * Round 13: replaces the old `/navigator` smart-form page. The smart
 * form is no longer needed because the persona bar (set on /playbook)
 * is global and persists everywhere.
 */
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { PersonaBar } from "@/components/playbook/persona-bar";
import { PersonaQuickPick } from "@/components/resources/persona-quick-pick";
import { ResourceDirectory } from "@/components/resources/resource-directory";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Resource } from "@/lib/matching";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Resources — Startup State",
  description:
    "Every Utah-state-supported program for founders, ranked for you. Filter by topic, community, and search.",
};

async function fetchResources(): Promise<Resource[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("resources")
    .select(
      "id, external_id, title, description, communities, topics, industries, locations, link, email"
    )
    .order("title");
  if (error) {
    console.error("/resources fetchResources:", error);
    return [];
  }
  return (data ?? []) as Resource[];
}

export default async function ResourcesPage() {
  const resources = await fetchResources();

  return (
    <>
      <Nav />
      <Suspense fallback={null}>
        <PersonaBar />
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
          <div className="relative mx-auto max-w-[1200px] px-6 py-16 sm:py-20">
            <p className="eyebrow !text-bright-green !mb-3">
              Utah&apos;s state-supported programs
            </p>
            <h1 className="h-display text-4xl sm:text-6xl max-w-3xl">
              <span className="serif-italic text-bright-green">
                {resources.length}
              </span>{" "}
              programs,{" "}
              <span className="serif-italic text-bright-green">
                ranked for you.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base sm:text-lg text-white/75 leading-relaxed">
              The full GOEO catalog — accelerators, grants, community spaces,
              workforce programs, mentorship. Set your persona and the list
              re-sorts to your stage, sector, and community. Ask the Navigator
              for a deeper look at any program.
            </p>
          </div>
        </section>

        {/* DEMO PERSONA QUICK-PICK */}
        <Suspense fallback={null}>
          <PersonaQuickPick />
        </Suspense>

        {/* DIRECTORY */}
        <Suspense fallback={null}>
          <ResourceDirectory resources={resources} />
        </Suspense>
      </main>
    </>
  );
}
