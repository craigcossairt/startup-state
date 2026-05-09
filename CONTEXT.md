# Context — Startup State (AI Builder Day Bounty)

A single, unified web app that serves Utah's startup ecosystem — both founders looking for resources and investors evaluating the ecosystem — entered for the GOED AI Builder Day bounty (submission 2026-05-09, 14:00 MT).

## Glossary

- **Playbook** — The unified resource + lifecycle product at `/playbook`. **Replaces the old Navigator and Journey.** A 4-stage, 19-step lifecycle (Thinking / Starting / Growing / Closing) where each step is its own URL with personalized AI-synthesized guidance + 2-4 cited GOEO programs. See ADR-0002. Surfaces:
  - `/playbook` — landing: 4 stage cards + persona bar + resume-where-you-left-off
  - `/playbook/<stage>` — stage hub: step grid + per-stage progress
  - `/playbook/<stage>/<step>` — the personalized step page (canonical content + AI synthesis + matched programs + curated links)
- **Persona Bar** — The sticky UI at the top of every Playbook page. Empty state takes a one-sentence NL description and infers the persona via Claude. Filled state shows persona summary chips. Edit panel exposes the 6-field form.
- **Canonical step content** — The body text + structured links + key claims for each of the 19 steps. Originally crawled from `startup.utah.gov` (one-shot ingest, not an ongoing sync). Stored in `journey_step_canonical`. Owned and editable by GOEO going forward.
- **Synthesis cache** — Per-`(step_id, persona_hash)` AI-generated step page output, stored in `playbook_synthesis`. Cache miss streams via SSE from `/api/playbook/synthesize`; cache hit replays instantly. The 19 general (no-persona) + 19×6 demo persona = 133 rows are pre-warmed.
- **Map** — The interactive Utah Startup Map at `/startups` (renamed from `/map` in M1). Investor-facing visual surface. Filterable by sector, stage, region, hiring status, revenue, founding year.
- **Careers** — The job-seeker view at `/careers` (renamed from `/talent` in M1). Same startup database filtered to `is_hiring = true`.
- **Persona** — The structured profile that drives Playbook synthesis + Map filtering. Schema:
  - `stage` (enum: **Thinking / Starting / Growing / Closing**) — lifecycle position. **Refactored in M2 from a 5-value financial-maturity enum (Idea / Pre-revenue / Early revenue / Scaling / Mature)**; see ADR-0002.
  - `sector` (enum: Software / FinTech / BioMedical / Manufacturing / Agriculture / Consumer / Energy / Security / Marketplaces / Other)
  - `region` (enum: Wasatch Front / Northern Utah / Southern Utah / Rural) — collapsed from 29 counties
  - `community` (multi-select: Woman-owned / Veteran / Student / Multicultural / New American)
  - `goal` (enum: Find funding / Get first customers / Hire / Expand internationally / Just exploring) — maps to Resource *Topic*
  - `revenue` (enum: Pre-revenue / <$1M / $1M-$10M / $10M-$100M / $100M+ / Undisclosed) — orthogonal financial axis
  Six canonical test personas (Jordan, Maria, Marcus, Priya, David, Dr. Amir) — remapped to the new 4-stage lifecycle in M2.
- **Resource** — A Utah state program, service, or support offering (source: `Resources List - Builder Day.xlsx`). Cited inline in Playbook step pages by AI synthesis. Tagged with *Topics* (primary actionable axis), *Communities* (strong differentiator), *Industries*, *Locations*.
- **Startup** — A Utah company appearing on the Map. Filterable by stage (**funding** stage: Idea / PreSeed / Seed / SeriesA / SeriesB / SeriesC / SeriesDPlus / Bootstrapped — distinct from the persona's lifecycle stage), sector, employees, city, hiring status, revenue, founding year.
- **Claim flow** — The self-service mechanism by which a *Startup* creates or claims its Map listing with basic verification. **Required scope** (bounty non-negotiable). Profile fields: name, website, employees, sector, founding year, LinkedIn, description, address, hiring status, job postings, photo gallery, revenue.
- **Verification** — A claim is verified by sending a magic link to an email at the company's website domain (e.g. to claim `alcomy.com` you need a link delivered to `<anything>@alcomy.com`). No magic-link-to-personal-email. Implemented via Supabase Auth.
- **Audit log** — Every change to a *Startup* profile records the actor (auth user id), timestamp, before/after JSON, and the IP. Stored in a `startup_audit_log` table populated by a Postgres trigger. Mitigates the "rogue employee at a claimed company" edge case and gives GOED a paper trail.

## Data quality notes

- **Resources `Industries` column** is mostly noise: ~85% of rows are tagged with all 10 industries. Treated as a weak filter pending stretch-goal AI re-tagging.
- **Resources `Locations` column** has the same problem at the county level. Collapsed to 4 regions for filtering.
- **Map `Employees` column**: 52/224 rows have the literal date `2024-02-10` instead of a count. Treat as Undisclosed at load time.
- **Map `Revenue`** doesn't exist in source data — schema field exists but most values are `Undisclosed` until claim flow populates them.

## Tech stack

- **Frontend**: Next.js 16 (App Router) + React + TypeScript + Tailwind + shadcn/ui
- **Backend**: Supabase (Postgres, Auth, Storage)
- **Hosting**: Vercel (preview URL per push)
- **Map**: Mapbox GL JS via `react-map-gl@v8`, custom Studio style, supercluster, fly-to on filter change
- **AI (user-facing chat)**: Anthropic Claude Haiku 4.5 via Vercel AI SDK — best polish for the demo
- **AI (background re-tagging stretch)**: Anthropic Claude Sonnet 4.6 — single-provider consistency; ~$0.20 for the 213-row batch
- **Package manager**: pnpm
- **Repo**: github.com/craigcossairt/startup-state

## Design direction

**Anchor + elevate.** Use GOED brand palette and type as the floor; elevate through restraint, motion, editorial layout, depth.

- Vibrant Green `#00A24C` only at moments of importance (CTAs, selected markers, key-resource highlights). Surfaces are off-white or Midnight.
- Mulish display 56–96px tracking `-0.02em` for hero statements. Source Serif 4 italic for "human" lines (persona callouts, quotes). Source Sans 3 for body. All-caps eyebrow labels at `0.18em` tracking.
- shadcn/ui themed via CSS variables: `--primary` = Vibrant Green; `--background` = white; `--foreground` = Midnight.
- Motion is calm — staggered fade-ins, smooth fly-to on map. No bouncy springs.
- Map default style is custom Mapbox Studio **dark** (projector-friendly); light variant available.
- **Cut from the brand:** the secondary palette (purple/orange/yellow/blue) for primary surfaces. Reserved for Map sector colors only, desaturated.
- **Hero numerals** — large Mulish numbers paired with serif italic captions for stat moments.

## Cut-line policy

Priority order if time runs short:
1. Navigator polish (highest priority — solves the stated problem)
2. Map polish + minimum-viable Claim flow (both required by bounty)
3. AI "Ask the Navigator" grounded chat layer (innovation)
4. **Stretch:** AI re-tagging of Resources for accurate Industry filter (Claude Sonnet 4.6)
5. **Stretch:** Photo gallery, job postings beyond simple list, advanced verification
6. **Stretch:** Admin UI (Supabase Studio is the fallback admin)
7. **Stretch:** Realtime hiring-status pulse on Map

## Build schedule (final)

Total ~15.5 working hours. Hard submission at 2026-05-09 14:00 MT.

| Phase | Window | Outcome |
|---|---|---|
| 0. Foundation | 16:30 → 17:30 | Next.js + Tailwind + shadcn + Supabase schema + first Vercel deploy |
| 1. Data ingestion | 17:30 → 18:30 | Resources + Startups in Supabase, geocoded, cleaned |
| 2. Navigator core | 18:30 → 21:30 | Smart form + matching + persona switcher + 6 working demo personas |
| 3. Map core | 21:30 → 02:00 | Mapbox dark style + clustering + filters + slide-over + Navigator deep-link |
| 💤 Sleep | 02:00 → 06:30 | 4.5h |
| 4. AI chat + Claim flow | 06:30 → 09:30 | Grounded Claude chat + magic-link claim + audit log |
| 5. Landing + polish + write-up | 09:30 → 12:30 | `/` hero + states + 1-pager + production deploy |
| 6. Buffer + drive | 12:30 → 14:00 | Bug fixes + drive |

**Conductor authority:** subagents may be dispatched in parallel for genuinely independent work (e.g., resource matching algorithm + smart form component + persona seed data during Phase 2).

## Phase 6 — Polish + Wow round (2026-05-08 evening)

After core build completed at 18:50 MT — well ahead of schedule. Locked-in extension:

1. **P1** Slide-over redesign (real logos + full address + tighter section dividers; pampam-quality)
2. **P2** Real GOED + Startup State logos in nav + favicon (replace "SS" placeholder)
3. **W1** Landing visual upgrade — topographic background pattern + cover-night-arches imagery + motion
4. **W2** Founder Journey — 4 lifecycle stages (Thinking / Starting / Growing / Closing) matching startup.utah.gov's existing IA, with the WalletHub "#1 best state to start a business" credibility callout
5. **B1** Photo gallery (Supabase Storage upload UI + slide-over display) — *bounty-required, formerly stretch*
6. **B2** Job postings list (rows in edit form + list in slide-over) — *bounty-required*
7. **P3** Self-add form (`/map/add` public, `pending` status) + approval queue at `/admin`
8. **W3** Job seeker channel — `/talent` page; third audience pillar after founders + investors
9. **P4** Responsive pass — Map filter overflow, Navigator stacking, mobile slide-over
10. **W4** Map search bar — type-ahead "Lehi B2B" filtering, fly-to on enter
11. **W6** Embed mode — `/map?embed=1` strips chrome for GOED to iframe on startup.utah.gov
12. **P5** Audit log filter (search by company / actor)

**Logo source policy:** primary = `logo.clearbit.com/<domain>`; fallback = Google Favicon API at sz=256; final fallback = initials avatar with sector color.

**Topographic background:** Heropatterns' MIT-licensed "topography" SVG pattern, tinted in brand greens at low opacity.

## Phase 7 — Refined polish + sticky WOW (2026-05-08 ~20:00 MT)

User-driven Round 7 polish + the staff's strategic asks. Locked-in:

### Polish bucket A
- **A1** Slide-over → narrower floating panel below nav (keeps nav clickable). Mobile stays full-screen.
- **A2** Search dropdown z-index fix (portaled).
- **A3** Demote "Claim listing" — secondary `Pencil` icon button in slide-over header.
- **A4** GOEO secondary logo in nav (md+); collapses to mark only on mobile.
- **A5** Replace Sparkles → SS mark on "Ask the Navigator"; persist on **every** page with context-appropriate suggestions.
- **A6** Fold "Why Utah?" into landing hero — no separate section.

### Map bucket B
- **B1** Logos on map dots — Mapbox image atlas seeded with Google Favicon API for each domain.
- **B2** Auto-photo seeding via `og:image` parse from each company's homepage; manual gallery overrides.
- **B3** Auto-jobs from careers page (Greenhouse/Lever public APIs fast-path; Claude extraction fallback).

### Strategic / WOW bucket C
- **C1 ★** Saved Searches with email digests — primary new WOW. "Save this filter" on `/map`, `/talent`, `/navigator` → email-gated saved row → Supabase Cron sends digest of new matches. Maps directly to staff's "notify me when X startup is available" wishlist.
- **C2** "Welcome back" sticky persona via localStorage; landing nudges return visitors.
- **C3** Investor outreach mode in `/admin` — curate filtered startups → shareable read-only "Utah Top 10"–style page for global investor outreach.

### Pages bucket D (revised per user)
- **D1** Events — *external link* in nav to `business.utah.gov/events/list/?tribe_eventcategory[0]=2732`. No internal page.
- **D2** News — internal `/news` page mirroring `startup.utah.gov/news/` content (don't fabricate).
- **D3** Footer — replicate `startup.utah.gov` footer content + style updates; **remove Journey column**; replace with email + social.
- **~~Contact~~** — dropped (footer covers it).
- **D4** Swag page — *deferred*; the Small Icon + Large Gradient patterns get used on page-section backgrounds instead.

### Brand patterns inventory
- **Topographical Lines** (in use) — varied-weight contour lines, purple 20% on midnight blue.
- **Small Icon** — brand mark tiled diagonally (alternating direction rows). Use: page-section backgrounds (footer, "Saved Searches" CTA panels).
- **Large Gradient** — overlapping mark glyphs at descending opacity. Use: hero side accents, statement sections.
