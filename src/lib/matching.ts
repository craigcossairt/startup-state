/**
 * Resource matching — turns a Persona + Resource list into a scored, sorted
 * list with human-readable "Recommended because" reasons.
 *
 * Scoring weights respect the data quality reality from CONTEXT.md:
 * - Topic match is the primary actionable signal.
 * - Community match is a strong differentiator (when persona declares one).
 * - Industry is mostly noise in source data — used only when narrowly tagged.
 * - Location/region is informational, not used in score.
 *
 * Reasons surface as chips on each Resource card so the user understands
 * WHY each result is recommended.
 */
import type { Persona, Goal, Stage } from "./persona";

export type Resource = {
  id: number;
  external_id: string | null;
  title: string;
  description: string | null;
  communities: string[];
  industries: string[];
  locations: string[];
  topics: string[];
  link: string | null;
  email: string | null;
};

export type ScoredResource = {
  resource: Resource;
  score: number;
  reasons: Reason[];
};

export type Reason = {
  kind: "goal" | "stage" | "community" | "industry" | "any";
  label: string;
};

/* -------- Goal → Topic mapping -------- */
const GOAL_TOPICS: Record<Goal, string[]> = {
  "Find funding": ["Funding"],
  "Get first customers": ["Marketing and Sales", "Entrepreneurship Communities"],
  Hire: ["Late Stage Growth"],
  "Expand internationally": ["International Trade"],
  "Just exploring": ["Start a Business", "Entrepreneurship Communities"],
};

/* -------- Stage → Topic mapping (secondary) -------- */
const STAGE_TOPICS: Record<Stage, string[]> = {
  Thinking: ["Start a Business", "Entrepreneurship Communities"],
  Starting: ["Start a Business", "Entrepreneurship Communities", "Funding", "Marketing and Sales"],
  Growing: ["Late Stage Growth", "International Trade", "Funding", "Marketing and Sales"],
  Closing: ["Late Stage Growth", "International Trade", "Close or Exit a Business"],
};

/* -------- Sector → Industry name in source data -------- */
const SECTOR_INDUSTRIES: Record<string, string[]> = {
  Software: ["Software and Information Technology"],
  FinTech: ["Financial Services", "Software and Information Technology"],
  BioMedical: ["Life Sciences and Healthcare"],
  Manufacturing: ["Manufacturing"],
  Agriculture: ["Agriculture"],
  Consumer: ["Consumer Packaged Goods", "Hospitality and Food Services"],
  Energy: ["Other"], // not in source taxonomy
  Security: ["Aerospace and Defense"], // closest analog
  Marketplaces: ["Other"],
  Other: ["Other"],
};

const REGION_TO_COUNTIES: Record<string, string[]> = {
  "Wasatch Front": ["Salt Lake", "Utah", "Davis", "Weber", "Tooele"],
  "Northern Utah": ["Cache", "Box Elder", "Rich", "Morgan"],
  "Southern Utah": ["Washington", "Iron", "Beaver", "Garfield", "Kane"],
  Rural: [
    "Daggett", "Duchesne", "Uintah", "Sanpete", "Sevier", "Juab", "Millard",
    "Carbon", "Emery", "Grand", "San Juan", "Wayne", "Piute", "Summit", "Wasatch",
  ],
};

export function matchResources(
  persona: Persona,
  resources: Resource[]
): ScoredResource[] {
  const goalTopics = new Set(GOAL_TOPICS[persona.goal] ?? []);
  const stageTopics = new Set(STAGE_TOPICS[persona.stage] ?? []);
  const personaCommunities = new Set(
    persona.communities.map((c) => normalizeCommunity(c))
  );
  const sectorIndustries = new Set(
    SECTOR_INDUSTRIES[persona.sector] ?? []
  );
  const personaCounties = new Set(REGION_TO_COUNTIES[persona.region] ?? []);

  const scored = resources.map<ScoredResource>((rawR) => {
    // Defensive defaults: jsonb columns in Supabase can be NULL on a row,
    // and the typed Resource interface declares them as string[] but
    // runtime data can violate that. Round 11 hit this on the new step
    // pages where matchResources runs on every visit.
    const r: Resource = {
      ...rawR,
      topics: rawR.topics ?? [],
      communities: rawR.communities ?? [],
      industries: rawR.industries ?? [],
      locations: rawR.locations ?? [],
    };
    const reasons: Reason[] = [];
    let score = 0;

    // 1. Goal -> Topic — primary signal (weight 3)
    const matchedGoalTopics = r.topics.filter((t) => goalTopics.has(t));
    if (matchedGoalTopics.length > 0) {
      score += 3 * matchedGoalTopics.length;
      reasons.push({
        kind: "goal",
        label: `For ${persona.goal.toLowerCase()}`,
      });
    }

    // 2. Stage -> Topic — secondary signal (weight 1.5)
    const matchedStageTopics = r.topics.filter((t) => stageTopics.has(t));
    if (matchedStageTopics.length > 0 && matchedGoalTopics.length === 0) {
      score += 1.5 * matchedStageTopics.length;
      reasons.push({
        kind: "stage",
        label: `${persona.stage.toLowerCase()} stage`,
      });
    }

    // 3. Community match — strong (weight 4) when persona has any
    if (personaCommunities.size > 0) {
      const matched = r.communities
        .map(normalizeCommunity)
        .filter((c) => personaCommunities.has(c));
      if (matched.length > 0) {
        score += 4 * matched.length;
        reasons.push({
          kind: "community",
          label: matched.map(prettyCommunity).join(" + "),
        });
      } else if (r.communities.includes("Any")) {
        score += 0.5;
      }
    } else {
      // No community persona → "Any"-tagged resources still score baseline
      if (r.communities.includes("Any")) score += 0.2;
    }

    // 4. Industry match — used only when resource has 1-3 industries
    //    (otherwise the row is "all-tagged" noise per the data audit)
    if (r.industries.length > 0 && r.industries.length <= 3) {
      const matched = r.industries.filter((i) => sectorIndustries.has(i));
      if (matched.length > 0) {
        score += 2 * matched.length;
        reasons.push({
          kind: "industry",
          label: `${persona.sector} focus`,
        });
      }
    }

    // 5. Region — informational only; small bonus when resource lists
    //    fewer counties (i.e., it's regionally specific)
    if (r.locations.length > 0 && r.locations.length <= 8) {
      const matched = r.locations.filter((l) => personaCounties.has(l));
      if (matched.length > 0) score += 0.3 * matched.length;
    }

    return { resource: r, score, reasons };
  });

  // Sort by score desc; for ties, alphabetical by title for determinism.
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.resource.title.localeCompare(b.resource.title);
  });

  return scored;
}

function normalizeCommunity(s: string): string {
  // The source data uses "Women" but we use "Woman-owned" in the persona.
  // Normalize both ends to a canonical token.
  const t = s.trim().toLowerCase();
  if (t === "women" || t === "woman-owned") return "women";
  if (t === "veteran") return "veteran";
  if (t === "student") return "student";
  if (t === "multicultural") return "multicultural";
  if (t === "new american") return "new-american";
  if (t === "rural") return "rural";
  if (t === "any") return "any";
  return t;
}

function prettyCommunity(token: string): string {
  return (
    {
      women: "Women-owned",
      veteran: "Veteran",
      student: "Student",
      multicultural: "Multicultural",
      "new-american": "New American",
      rural: "Rural",
    }[token] ?? token
  );
}
