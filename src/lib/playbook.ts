/**
 * Playbook data layer.
 *
 * The Playbook merges the old /journey + /navigator products into a
 * single lifecycle-driven, persona-personalized experience.
 *
 *   /playbook                    → landing (stage cards + persona bar)
 *   /playbook/<stage>            → stage hub (step grid)
 *   /playbook/<stage>/<step>     → personalized step page
 *
 * Stage URL slugs match `STAGE_ID` from src/lib/persona.ts so deep-links
 * survive between products.
 */
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Persona } from "./persona";
import { STAGE_ID, STAGE_LABEL, type Stage } from "./persona";

/** Slug → canonical Stage. */
export const SLUG_TO_STAGE: Record<string, Stage> = Object.fromEntries(
  (Object.entries(STAGE_ID) as [Stage, string][]).map(([s, slug]) => [slug, s])
) as Record<string, Stage>;

export type CanonicalLink = {
  url: string;
  label: string;
  role: "program" | "form" | "external-resource" | "further-reading" | string;
};

export type CanonicalStep = {
  step_id: string;
  stage: string;             // slug, e.g. "starting"
  step_index: number;
  title: string;
  source_url: string;
  body_md: string;
  links: CanonicalLink[];
  key_claims: string[];
  ingested_at: string;
  edited_at: string | null;
};

export async function fetchAllCanonicalSteps(): Promise<CanonicalStep[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("journey_step_canonical")
    .select("*")
    .order("stage", { ascending: true })
    .order("step_index", { ascending: true });
  if (error) {
    console.error("fetchAllCanonicalSteps:", error);
    return [];
  }
  return (data ?? []) as CanonicalStep[];
}

export async function fetchStepsForStage(
  stageSlug: string
): Promise<CanonicalStep[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("journey_step_canonical")
    .select("*")
    .eq("stage", stageSlug)
    .order("step_index", { ascending: true });
  if (error) {
    console.error("fetchStepsForStage:", error);
    return [];
  }
  return (data ?? []) as CanonicalStep[];
}

export async function fetchStep(
  stageSlug: string,
  stepId: string
): Promise<CanonicalStep | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("journey_step_canonical")
    .select("*")
    .eq("stage", stageSlug)
    .eq("step_id", stepId)
    .maybeSingle();
  if (error) {
    console.error("fetchStep:", error);
    return null;
  }
  return data as CanonicalStep | null;
}

/**
 * Stable hash of the persona-relevant fields. Used as the cache key for
 * AI-synthesized step pages. Empty string for the no-persona "general"
 * version.
 */
export function personaHash(p: Persona | null): string {
  if (!p) return "";
  // Use a sorted, normalized representation to keep hashes stable across
  // option order. crypto.subtle isn't on the server here, so use a
  // fast non-crypto hash: it's deterministic, that's all we need.
  const norm = [
    p.stage,
    p.sector,
    p.region,
    [...p.communities].sort().join("|"),
    p.goal,
    p.revenue,
  ].join("::");
  // Simple FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i += 1) {
    h ^= norm.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Stage card metadata for the /playbook landing. */
export type StageCard = {
  stage: Stage;
  slug: string;
  label: string;
  shortLabel: string;
  /** Brand accent hex */
  accent: string;
};

export const STAGE_CARDS: StageCard[] = [
  { stage: "Thinking",  slug: STAGE_ID.Thinking, label: STAGE_LABEL.Thinking,  shortLabel: "Thinking",  accent: "#FFAD00" },
  { stage: "Starting",  slug: STAGE_ID.Starting, label: STAGE_LABEL.Starting,  shortLabel: "Starting",  accent: "#13DF81" },
  { stage: "Growing",   slug: STAGE_ID.Growing,  label: STAGE_LABEL.Growing,   shortLabel: "Growing",   accent: "#00A24C" },
  { stage: "Closing",   slug: STAGE_ID.Closing,  label: STAGE_LABEL.Closing,   shortLabel: "Closing",   accent: "#8E32F5" },
];
