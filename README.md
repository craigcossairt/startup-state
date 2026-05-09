# Startup State

A submission for the Utah Governor's Office of Economic Opportunity (GOED) AI Builder Day bounty.

**Live demo:** https://startup-state-opal.vercel.app
**Repo:** https://github.com/craigcossairt/startup-state

---

## The problem

The bounty page from GOED nailed it: *"Founders don't need more resources. They need clarity."*
[startup.utah.gov](https://startup.utah.gov) catalogs 200+ programs, but functions like a library — a founder still has to know what they're looking for to find what they need.

International investors evaluating Utah's ecosystem face a parallel problem: there is no single, beautiful, filterable view of the state's startup landscape they can project on a screen.

## What we built

**One unified app — Startup State — with four interconnected products:**

1. **The Journey** — GOEO's 19-step entrepreneur journey codified into four lifecycle bands (Thinking of starting → Starting → Growing → Closing). Every step deep-links to the canonical guidance on startup.utah.gov. Each band hands off to the Navigator with the matching stage prefilled.
2. **The Navigator** — a single-screen smart form (6 questions, ~30 seconds) that surfaces a personalized list of state resources with **visible reasoning** ("Recommended because: Veteran + Manufacturing + Pre-revenue"). A grounded Claude assistant ("Ask the Navigator") with **tool use** can answer follow-ups *and* drive the map filters via natural language ("show me bio companies that are hiring" → URL updates → map re-filters).
3. **The Map** — every tracked Utah startup as a sector-colored marker on a custom Mapbox dark-style basemap, with the company's logo baked into the dot. Filter by sector, stage, region, revenue, hiring status, or founding year. Click a marker for a full company sheet with photos, open roles auto-extracted from the careers URL, and a one-click claim CTA.
4. **Talent + Swag** — a job-seeker channel filtered to companies actively hiring, plus a brand-faithful merch page that demonstrates GOEO's design language end-to-end.

Plus the bounty's required leg — **self-service profile claims**:
- Magic-link verification scoped to the company's website domain (you must have an email at `@<company-website>` to claim).
- An audit-log Postgres trigger records every edit (actor, timestamp, before/after JSON) — a tamper-evident paper trail for GOED, surfaced in `/admin`.

## Why it scores against the rubric

| Dimension | What we did |
|---|---|
| **Usability & Experience (30%)** | One screen, six fields, instant filtering. Persona switcher demo lets a judge see all six tested personas (Jordan, Maria, Marcus, Priya, David, Dr. Amir) produce visibly different results in 30 seconds. |
| **Technical Execution (25%)** | Next.js 16 + Supabase Postgres with RLS + Vercel + Mapbox + Vercel AI SDK + Anthropic. Every layer is the production-quality default for the stack. Audit log via Postgres trigger. URL is the source of truth — bookmarkable persona, deep-link from Navigator → Map. |
| **Design & Visual Impact (25%)** | Anchored in GOED's existing brand (Vibrant Green, Midnight, Mulish + Source Sans + Source Serif) and elevated through restraint, motion, and editorial typography. Custom Mapbox dark style for the investor surface. |
| **Innovation & Creativity (20%)** | Grounded chat that cites only the resources we surfaced — not generic LLM advice. Demo persona switcher as a built-in QA harness for the bounty's six test cases. Email-on-domain verification is a real, novel solution to "basic verification" rather than a manual queue. |

## Honest data-quality notes

We audited the source spreadsheets and found:
- The `Industries` column on resources is mostly noise (~85% of rows tagged with all 10 industries). We surface industry as a Persona dimension but score it gently — a stretch goal is AI-retagging the corpus with Claude Sonnet so industry filtering becomes meaningful.
- 52/224 startups had a literal date `2024-02-10` in the Employees column. We treat those as `Undisclosed`. The claim flow lets owners correct it.
- 67-city centroid lookup with deterministic per-startup jitter so co-located markers don't overlap. Owners can submit precise addresses via the claim flow.

These are explicit in `CONTEXT.md` and `docs/adr/0001-supabase-as-data-layer.md`.

## What we'd do next (if we win)

- **Realtime hiring pulse**: when a startup toggles `is_hiring`, their marker pulses green for all viewers via Supabase Realtime — a literal "did you surprise us" demo moment.
- **Investor outreach campaigns**: ship a sticky CTA + email-template generator so GOEO staff can drip the map link to international SWFs and family offices.
- **Notifications layer**: founders subscribe to "new program in your stage" alerts — push hot resources without a homepage banner war.

## Architecture at a glance

```
Next.js 16 App Router (Vercel, Fluid Compute)
 ├── /                — landing
 ├── /journey         — 19-step entrepreneur lifecycle (deep-links to startup.utah.gov)
 ├── /navigator       — smart form + Ask the Navigator (Claude Haiku 4.5 + tool use)
 ├── /map             — Mapbox dark + sector + logo markers + filters + slide-over
 ├── /talent          — job-seeker view, hiring companies only
 ├── /swag            — brand merch surface (design-system showcase)
 ├── /claim/[id]      — email-on-domain claim form
 ├── /claim/[id]/edit — owner-only profile editor (with photo upload)
 ├── /admin           — claim queue + audit log (GOED staff)
 └── /api/{chat,claim,startups,favicon} + /auth/callback

Supabase Postgres
 ├── resources, startups (RLS: public read of published)
 ├── claim_requests (insert by anon, read own only)
 ├── startup_audit_log (service-role only; populated by trigger)
 ├── startup_photos (path-based RLS — owner of startup_id only)
 └── auth.users (magic-link OTP)

Supabase Storage
 └── startup-photos/<startup_id>/...  — owner-write via auth.uid() RLS
```

## Local setup

```bash
pnpm install
cp .env.example .env.local   # then fill in Supabase + Anthropic + Mapbox keys
pnpm dev
```

Required env vars:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (only needed for one-time data ingest)
- `ANTHROPIC_API_KEY`
- `NEXT_PUBLIC_MAPBOX_TOKEN`

## Credits

Built solo by Craig Cossairt with [Claude Code](https://claude.ai/code) (Opus 4.7).
Brand foundation from Claude Design's ingest of the existing Startup State design system.
Resource and Map data provided by GOED.
