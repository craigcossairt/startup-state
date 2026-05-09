/**
 * Startup type — mirrors the `startups` table in Supabase.
 * The Map and Navigator both consume this shape.
 */

export type Startup = {
  id: string;
  slug: string | null;
  name: string;
  website: string | null;
  linkedin_url: string | null;
  description: string | null;
  full_address: string | null;
  city: string | null;
  region: "Wasatch Front" | "Northern Utah" | "Southern Utah" | "Rural" | null;
  lat: number;
  lng: number;
  sector: SectorEnum;
  stage: StageEnum | null;
  employees_bucket: EmployeesEnum;
  revenue_bucket: RevenueEnum;
  founding_year: number | null;
  is_hiring: boolean;
  careers_url: string | null;
  logo_url: string | null;
  og_image_url: string | null;
};

export type SectorEnum =
  | "Software"
  | "FinTech"
  | "BioMedical"
  | "Manufacturing"
  | "Agriculture"
  | "Consumer"
  | "Energy"
  | "Security"
  | "Marketplaces"
  | "Other";

export type StageEnum =
  | "Idea"
  | "PreSeed"
  | "Seed"
  | "SeriesA"
  | "SeriesB"
  | "SeriesC"
  | "SeriesDPlus"
  | "Bootstrapped";

export type EmployeesEnum =
  | "1"
  | "2-10"
  | "11-50"
  | "51-200"
  | "201-500"
  | "501-1K"
  | "1K-5K"
  | "Undisclosed";

export type RevenueEnum =
  | "Pre-revenue"
  | "<$1M"
  | "$1M-$10M"
  | "$10M-$100M"
  | "$100M+"
  | "Undisclosed";

export const SECTOR_COLORS: Record<SectorEnum, string> = {
  Software: "#00A24C",
  FinTech: "#0D9DFF",
  BioMedical: "#8E32F5",
  Manufacturing: "#FF6840",
  Agriculture: "#13DF81",
  Consumer: "#FFAD00",
  Energy: "#A3F0AE",
  Security: "#0021FF",
  Marketplaces: "#D3D4D9",
  Other: "#6B6C70",
};

export const STAGE_LABEL: Record<StageEnum, string> = {
  Idea: "Idea",
  PreSeed: "Pre-Seed",
  Seed: "Seed",
  SeriesA: "Series A",
  SeriesB: "Series B",
  SeriesC: "Series C",
  SeriesDPlus: "Series D+",
  Bootstrapped: "Bootstrapped",
};

export const SECTOR_LABEL: Record<SectorEnum, string> = {
  Software: "Software",
  FinTech: "FinTech",
  BioMedical: "Bio / Medical",
  Manufacturing: "Manufacturing",
  Agriculture: "Agriculture",
  Consumer: "Consumer",
  Energy: "Energy",
  Security: "Security",
  Marketplaces: "Marketplaces",
  Other: "Other",
};

export const ALL_SECTORS: SectorEnum[] = [
  "Software", "FinTech", "BioMedical", "Manufacturing", "Agriculture",
  "Consumer", "Energy", "Security", "Marketplaces", "Other",
];

export const ALL_STAGES: StageEnum[] = [
  "Idea", "PreSeed", "Seed", "SeriesA", "SeriesB",
  "SeriesC", "SeriesDPlus", "Bootstrapped",
];

export const ALL_REGIONS: NonNullable<Startup["region"]>[] = [
  "Wasatch Front", "Northern Utah", "Southern Utah", "Rural",
];

export const ALL_REVENUES: RevenueEnum[] = [
  "Pre-revenue", "<$1M", "$1M-$10M", "$10M-$100M", "$100M+", "Undisclosed",
];
