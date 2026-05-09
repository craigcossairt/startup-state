/**
 * Persona — the structured profile produced by the Navigator's smart form.
 * Six fields. Drives both Resource matching and Map filtering.
 *
 * The six bounty test personas are codified at the bottom of this file —
 * they back the persona-switcher demo affordance.
 */

/**
 * The founder's lifecycle stage. Same canonical 4-stage system that
 * appears on startup.utah.gov's Entrepreneur Journey + the Playbook
 * landing's stage cards. Drives both Resource matching and the URL
 * shape of /playbook/<stage>/<step>.
 *
 * (Previously this enum had 5 values that conflated lifecycle with
 * financial maturity; revenue is now the orthogonal axis on
 * `Persona.revenue`. See ADR-0002.)
 */
export const STAGES = [
  "Thinking",
  "Starting",
  "Growing",
  "Closing",
] as const;
export type Stage = (typeof STAGES)[number];

/** Stage IDs as used in URL slugs, matching startup.utah.gov's hash IDs. */
export const STAGE_ID: Record<Stage, string> = {
  Thinking: "thinking-of-starting",
  Starting: "starting",
  Growing: "growing",
  Closing: "closing",
};

export const STAGE_LABEL: Record<Stage, string> = {
  Thinking: "Thinking of starting",
  Starting: "Starting my business",
  Growing: "Growing my business",
  Closing: "Closing or selling",
};

export const SECTORS = [
  "Software",
  "FinTech",
  "BioMedical",
  "Manufacturing",
  "Agriculture",
  "Consumer",
  "Energy",
  "Security",
  "Marketplaces",
  "Other",
] as const;
export type Sector = (typeof SECTORS)[number];

export const REGIONS = [
  "Wasatch Front",
  "Northern Utah",
  "Southern Utah",
  "Rural",
] as const;
export type Region = (typeof REGIONS)[number];

export const COMMUNITIES = [
  "Woman-owned",
  "Veteran",
  "Student",
  "Multicultural",
  "New American",
] as const;
export type Community = (typeof COMMUNITIES)[number];

export const GOALS = [
  "Find funding",
  "Get first customers",
  "Hire",
  "Expand internationally",
  "Just exploring",
] as const;
export type Goal = (typeof GOALS)[number];

export const REVENUES = [
  "Pre-revenue",
  "<$1M",
  "$1M-$10M",
  "$10M-$100M",
  "$100M+",
  "Undisclosed",
] as const;
export type Revenue = (typeof REVENUES)[number];

export type Persona = {
  stage: Stage;
  sector: Sector;
  region: Region;
  communities: Community[];
  goal: Goal;
  revenue: Revenue;
};

/** Empty persona — what an unfilled smart form starts as. */
export const EMPTY_PERSONA: Persona = {
  stage: "Thinking",
  sector: "Other",
  region: "Wasatch Front",
  communities: [],
  goal: "Just exploring",
  revenue: "Pre-revenue",
};

/** -------------------- The six bounty test personas -------------------- */

export type DemoPersona = {
  id: string;
  name: string;
  age: number;
  city: string;
  oneLiner: string;
  persona: Persona;
};

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: "jordan",
    name: "Jordan",
    age: 20,
    city: "Salt Lake City",
    oneLiner: "Pre-seed founder at the idea stage.",
    persona: {
      stage: "Thinking",
      sector: "Software",
      region: "Wasatch Front",
      communities: ["Student"],
      goal: "Just exploring",
      revenue: "Pre-revenue",
    },
  },
  {
    id: "maria",
    name: "Maria",
    age: 38,
    city: "Washington County",
    oneLiner: "Scaling a rural agricultural business; woman-owned.",
    persona: {
      stage: "Growing",
      sector: "Agriculture",
      region: "Southern Utah",
      communities: ["Woman-owned"],
      goal: "Find funding",
      revenue: "$1M-$10M",
    },
  },
  {
    id: "marcus",
    name: "Marcus",
    age: 34,
    city: "Ogden",
    oneLiner: "Veteran transitioning into custom fabrication / manufacturing.",
    persona: {
      stage: "Starting",
      sector: "Manufacturing",
      region: "Northern Utah",
      communities: ["Veteran"],
      goal: "Get first customers",
      revenue: "Pre-revenue",
    },
  },
  {
    id: "priya",
    name: "Priya",
    age: 31,
    city: "Salt Lake City",
    oneLiner: "B2B SaaS, 18 months of revenue, courting angels & VCs.",
    persona: {
      stage: "Growing",
      sector: "Software",
      region: "Wasatch Front",
      communities: [],
      goal: "Find funding",
      revenue: "<$1M",
    },
  },
  {
    id: "david",
    name: "David",
    age: 45,
    city: "Provo",
    oneLiner: "FDA-cleared medical device co., 12 employees, eyes on EU/APAC.",
    persona: {
      stage: "Growing",
      sector: "BioMedical",
      region: "Wasatch Front",
      communities: [],
      goal: "Expand internationally",
      revenue: "$1M-$10M",
    },
  },
  {
    id: "amir",
    name: "Dr. Amir",
    age: 29,
    city: "Salt Lake City",
    oneLiner: "PhD commercializing research; first time founding.",
    persona: {
      stage: "Thinking",
      sector: "BioMedical",
      region: "Wasatch Front",
      communities: ["Student"],
      goal: "Just exploring",
      revenue: "Pre-revenue",
    },
  },
];

export function findDemoPersona(id: string): DemoPersona | undefined {
  return DEMO_PERSONAS.find((p) => p.id === id);
}

/** URL-param round-trip helpers. */
export function personaToParams(p: Persona): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set("stage", p.stage);
  sp.set("sector", p.sector);
  sp.set("region", p.region);
  sp.set("goal", p.goal);
  sp.set("revenue", p.revenue);
  for (const c of p.communities) sp.append("community", c);
  return sp;
}

export function paramsToPersona(sp: URLSearchParams): Persona {
  const stage = sp.get("stage") as Stage | null;
  const sector = sp.get("sector") as Sector | null;
  const region = sp.get("region") as Region | null;
  const goal = sp.get("goal") as Goal | null;
  const revenue = sp.get("revenue") as Revenue | null;
  const communities = sp.getAll("community").filter(
    (c): c is Community => (COMMUNITIES as readonly string[]).includes(c)
  );
  return {
    stage: stage && (STAGES as readonly string[]).includes(stage) ? stage : EMPTY_PERSONA.stage,
    sector: sector && (SECTORS as readonly string[]).includes(sector) ? sector : EMPTY_PERSONA.sector,
    region: region && (REGIONS as readonly string[]).includes(region) ? region : EMPTY_PERSONA.region,
    communities,
    goal: goal && (GOALS as readonly string[]).includes(goal) ? goal : EMPTY_PERSONA.goal,
    revenue: revenue && (REVENUES as readonly string[]).includes(revenue) ? revenue : EMPTY_PERSONA.revenue,
  };
}
