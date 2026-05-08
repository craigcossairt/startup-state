"""
Startup State data ingestion.

Reads:
- "Resources List - Builder Day.xlsx"
- "Map Data for Builder Day .xlsx"

Produces:
- data/resources.json — cleaned Resource rows
- data/startups.json — cleaned Startup rows with lat/lng

Cleaning rules:
- Resources Industries column: kept verbatim (data is poorly tagged in source — see CONTEXT.md).
- Resources Locations: kept; we derive a region in app code from city instead.
- Map Employees column: 52 rows have a literal date '2024-02-10' instead of a count.
  -> emit 'Undisclosed'.
- Map Stage: trim whitespace, normalize.
- Sector: trim, normalize to enum.
- Region: derive from city (see UTAH_REGIONS).
- Geo: city -> centroid lookup with small deterministic jitter for visual separation.
"""
from __future__ import annotations
import json
import re
import hashlib
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
RESOURCES_XLSX = ROOT / "Resources List - Builder Day.xlsx"
MAP_XLSX = ROOT / "Map Data for Builder Day .xlsx"
OUT_DIR = ROOT / "data"
OUT_DIR.mkdir(exist_ok=True)


# ---------- Utah city -> lat/lng centroid ----------
# Hand-curated for the cities that appear in the Map Data.
# Source: public Wikipedia/Wikidata centroid coords. Good enough for an
# investor-facing map; the Claim flow lets startups submit a precise
# geocoded address as a follow-up enrichment.
CITY_COORDS: dict[str, tuple[float, float]] = {
    "Salt Lake City":     (40.7608, -111.8910),
    "Lehi":               (40.3916, -111.8508),
    "Provo":              (40.2338, -111.6585),
    "Orem":               (40.2969, -111.6946),
    "Draper":             (40.5247, -111.8638),
    "Park City":          (40.6461, -111.4980),
    "South Jordan":       (40.5621, -111.9297),
    "Pleasant Grove":     (40.3641, -111.7385),
    "Sandy":              (40.5649, -111.8389),
    "American Fork":      (40.3769, -111.7958),
    "Lindon":             (40.3413, -111.7208),
    "Cottonwood Heights": (40.6197, -111.8110),
    "St. George":         (37.0965, -113.5684),
    "Heber City":         (40.5070, -111.4133),
    "Kaysville":          (41.0353, -111.9383),
    "Midvale":            (40.6111, -111.8980),
    "Herriman":           (40.5141, -112.0330),
    "West Valley City":   (40.6916, -112.0011),
    "Fruit Heights":      (41.0294, -111.9072),
    "Bluffdale":          (40.4926, -111.9388),
    "West Jordan":        (40.6097, -111.9391),
    "Layton":             (41.0602, -111.9711),
    "Riverton":           (40.5219, -111.9391),
    "Murray":             (40.6669, -111.8880),
    "Holladay":           (40.6688, -111.8243),
    "Logan":              (41.7370, -111.8338),
    "Ogden":              (41.2230, -111.9738),
    "Bountiful":          (40.8894, -111.8807),
    "Springville":        (40.1652, -111.6108),
    "Centerville":        (40.9180, -111.8722),
    "Vineyard":           (40.3263, -111.7558),
    "Saratoga Springs":   (40.3494, -111.9043),
    "Eagle Mountain":     (40.3144, -112.0067),
    "Spanish Fork":       (40.1149, -111.6549),
    "Cedar City":         (37.6775, -113.0619),
    "Brigham City":       (41.5102, -112.0155),
    "Roy":                (41.1616, -112.0263),
    "Clinton":            (41.1410, -112.0469),
    "Clearfield":         (41.1107, -112.0258),
    "Tooele":             (40.5308, -112.2983),
    "Hurricane":          (37.1750, -113.2894),
    "Washington":         (37.1303, -113.5083),
    "Ivins":              (37.1719, -113.6802),
    "Mapleton":           (40.1297, -111.5780),
    "Payson":             (40.0444, -111.7321),
    "Highland":           (40.4252, -111.8013),
    "Alpine":             (40.4530, -111.7716),
    "Cedar Hills":        (40.4135, -111.7549),
    "Farmington":         (40.9805, -111.8869),
    "Syracuse":           (41.0887, -112.0658),
    "South Salt Lake":    (40.7191, -111.8881),
    "North Salt Lake":    (40.8485, -111.9069),
    "Taylorsville":       (40.6677, -111.9388),
    "Magna":              (40.7088, -112.1019),
    "Kearns":             (40.6597, -112.0086),
    "Mountain Green":     (41.1746, -111.7691),
    "Morgan":             (41.0383, -111.6772),
    "Tremonton":          (41.7110, -112.1655),
    "Smithfield":         (41.8388, -111.8316),
    "North Logan":        (41.7679, -111.8071),
    "Hyde Park":          (41.7913, -111.8155),
    "Nibley":             (41.6752, -111.8538),
    "Providence":         (41.7068, -111.8174),
    "Wellsville":         (41.6385, -111.9324),
    "Mendon":             (41.7166, -111.9802),
    "Hyrum":              (41.6338, -111.8527),
    "Richmond":           (41.9211, -111.8047),
    "Lewiston":           (41.9763, -111.8635),
    "Trenton":            (41.9085, -111.9388),
    "Cornish":            (41.9716, -111.9611),
}

# Default for unknown cities — center of Utah-ish, far from Wasatch Front
UNKNOWN_CITY_COORD = (40.0, -111.5)


def jitter(seed: str) -> tuple[float, float]:
    """Deterministic, small lat/lng jitter so co-located startups don't overlap exactly."""
    h = hashlib.md5(seed.encode()).digest()
    # ~ +/- 0.012 deg ≈ 1.3 km
    dlat = ((h[0] - 128) / 128) * 0.012
    dlng = ((h[1] - 128) / 128) * 0.012
    return dlat, dlng


# Region buckets per CONTEXT.md
WASATCH_FRONT = {
    "Salt Lake City", "Lehi", "Provo", "Orem", "Draper", "Sandy", "South Jordan",
    "West Jordan", "Riverton", "Bluffdale", "Herriman", "Murray", "Holladay",
    "Cottonwood Heights", "South Salt Lake", "North Salt Lake", "West Valley City",
    "Taylorsville", "Magna", "Kearns", "Midvale", "Highland", "Alpine", "Cedar Hills",
    "Mapleton", "Springville", "Spanish Fork", "Payson", "Pleasant Grove",
    "American Fork", "Lindon", "Vineyard", "Saratoga Springs", "Eagle Mountain",
    "Layton", "Kaysville", "Centerville", "Bountiful", "Farmington",
    "Fruit Heights", "Syracuse", "Park City", "Heber City",
}
NORTHERN_UTAH = {
    "Ogden", "Roy", "Clinton", "Clearfield", "Brigham City", "Tremonton",
    "Logan", "Smithfield", "North Logan", "Hyde Park", "Nibley", "Providence",
    "Wellsville", "Mendon", "Hyrum", "Richmond", "Lewiston", "Trenton", "Cornish",
    "Mountain Green", "Morgan",
}
SOUTHERN_UTAH = {
    "St. George", "Hurricane", "Washington", "Ivins", "Cedar City",
}


def derive_region(city: str | None) -> str:
    if not city:
        return "Wasatch Front"
    c = city.strip()
    if c in WASATCH_FRONT:
        return "Wasatch Front"
    if c in NORTHERN_UTAH:
        return "Northern Utah"
    if c in SOUTHERN_UTAH:
        return "Southern Utah"
    return "Rural"


SECTOR_NORMALIZE = {
    "B2B Software": "Software",
    "Software": "Software",
    "Consumer": "Consumer",
    "FinTech": "FinTech",
    "Bio/Medical Tech": "BioMedical",
    "BioMedical": "BioMedical",
    "Security": "Security",
    "Energy": "Energy",
    "Marketplaces": "Marketplaces",
    "Manufacturing": "Manufacturing",
    "Agriculture": "Agriculture",
}


def normalize_sector(s: str | None) -> str:
    if not s:
        return "Other"
    s = s.strip()
    return SECTOR_NORMALIZE.get(s, "Other")


STAGE_NORMALIZE = {
    "Pre-Seed": "PreSeed",
    "Seed": "Seed",
    "Series A": "SeriesA",
    "Series B": "SeriesB",
    "Series C": "SeriesC",
    "Series D+": "SeriesDPlus",
    "Bootstrapped": "Bootstrapped",
}


def normalize_stage(s: str | None) -> str | None:
    if not s:
        return None
    s = s.strip()
    return STAGE_NORMALIZE.get(s)


EMP_NORMALIZE = {
    "1": "1",
    "2-10": "2-10",
    "11-50": "11-50",
    "51-200": "51-200",
    "201-500": "201-500",
    "501-1K": "501-1K",
    "1K-5K": "1K-5K",
}


def normalize_employees(s) -> str:
    if not s:
        return "Undisclosed"
    if hasattr(s, "year"):  # the famous 2024-02-10 datetime bug in the source
        return "Undisclosed"
    s = str(s).strip()
    return EMP_NORMALIZE.get(s, "Undisclosed")


def slugify(s: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s or "x"


def parse_address_city(addr: str | None) -> str | None:
    """Pull the city from 'Street, City, UT' format addresses."""
    if not addr:
        return None
    parts = [p.strip() for p in str(addr).split(",")]
    if len(parts) >= 2:
        return parts[-2]
    return None


def main() -> None:
    # ---------- Resources ----------
    print("Loading resources...")
    wb = openpyxl.load_workbook(RESOURCES_XLSX, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    headers = rows[0]
    idx = {h: i for i, h in enumerate(headers)}
    resources: list[dict] = []
    for row in rows[1:]:
        if not row[idx["Title"]]:
            continue
        external_id = str(row[idx["id"]] or "").rstrip(".0").replace(".0", "")
        resources.append({
            "external_id": external_id or None,
            "title": row[idx["Title"]],
            "description": row[idx["description"]] or "",
            "communities": [c.strip() for c in (row[idx["Communities"]] or "").split("|") if c.strip()],
            "industries":  [c.strip() for c in (row[idx["Industries"]]  or "").split("|") if c.strip()],
            "locations":   [c.strip() for c in (row[idx["Locations"]]   or "").split("|") if c.strip()],
            "topics":      [c.strip() for c in (row[idx["Topics"]]      or "").split("|") if c.strip()],
            "link": row[idx["link"]] or None,
            "email": row[idx["email"]] or None,
        })
    print(f"  {len(resources)} resources")

    # ---------- Startups ----------
    print("Loading startups...")
    wb2 = openpyxl.load_workbook(MAP_XLSX, data_only=True)
    ws2 = wb2.active
    rows2 = list(ws2.iter_rows(values_only=True))
    headers2 = rows2[0]
    idx2 = {h: i for i, h in enumerate(headers2)}
    name_col = "Startup Name "
    addr_col = "Full Address"
    desc_col = "Description of startup"
    web_col = "Website"
    stage_col = "Stage"
    emp_col = "# of Employees "
    sec_col = "Section"
    li_col = "LinkedIn Link (map it to Links to get the logo)"

    startups: list[dict] = []
    seen_slugs: set[str] = set()
    for row in rows2[1:]:
        name = (row[idx2[name_col]] or "").strip() if idx2.get(name_col) is not None else None
        if not name:
            continue
        addr = (row[idx2[addr_col]] or "").strip() if idx2.get(addr_col) is not None else None
        city = parse_address_city(addr)
        base = CITY_COORDS.get(city or "", UNKNOWN_CITY_COORD)
        dlat, dlng = jitter(name)
        lat = base[0] + dlat
        lng = base[1] + dlng

        slug = slugify(name)
        if slug in seen_slugs:
            slug = f"{slug}-{abs(hash(name)) % 9999}"
        seen_slugs.add(slug)

        startups.append({
            "slug": slug,
            "name": name,
            "website": (row[idx2[web_col]] or "").strip() or None,
            "linkedin_url": (row[idx2[li_col]] or "").strip() or None,
            "description": (row[idx2[desc_col]] or "").strip() or None,
            "full_address": addr,
            "city": city,
            "region": derive_region(city),
            "lat": lat,
            "lng": lng,
            "sector": normalize_sector(row[idx2[sec_col]] if idx2.get(sec_col) is not None else None),
            "stage": normalize_stage(row[idx2[stage_col]] if idx2.get(stage_col) is not None else None),
            "employees_bucket": normalize_employees(row[idx2[emp_col]] if idx2.get(emp_col) is not None else None),
            "revenue_bucket": "Undisclosed",
            "is_hiring": False,
            "status": "published",
        })
    print(f"  {len(startups)} startups")

    # write
    (OUT_DIR / "resources.json").write_text(
        json.dumps(resources, indent=2, ensure_ascii=False, default=str), encoding="utf-8"
    )
    (OUT_DIR / "startups.json").write_text(
        json.dumps(startups, indent=2, ensure_ascii=False, default=str), encoding="utf-8"
    )
    print(f"\nWrote data/resources.json and data/startups.json")


if __name__ == "__main__":
    main()
