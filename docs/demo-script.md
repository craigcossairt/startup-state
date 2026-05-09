# Live demo script — Startup State

**Submission deadline:** 2026-05-09, 14:00 MT
**Live URL:** https://startup-state-opal.vercel.app
**Repo:** https://github.com/craigcossairt/startup-state

---

## Pre-demo checklist (run on the morning of)

- [ ] Open https://startup-state-opal.vercel.app in a fresh browser window — it should load fast.
- [ ] Test the persona switcher: click "Demo as" → click each of the 6 personas → verify the form auto-fills and results re-shape. ~30 seconds.
- [ ] Open `/journey` — confirm the 19-step entrepreneur journey loads with all four lifecycle bands.
- [ ] Open `/map`. Check markers render with company logos baked in. Click any marker; the slide-over should appear with claim CTA + open jobs.
- [ ] Open `/admin`. Confirm the audit log entries are still there.
- [ ] Open the floating "Ask the Navigator" CTA. Try: *"Show me bio companies that are hiring"* — wait for the streaming reply, watch the URL pick up `sector=BioMedical&hiring=true` and the map re-filter automatically.
- [ ] Confirm the Mapbox token is still valid (free tier is generous; should be fine).

If anything is broken, rerun `vercel deploy --prod --yes` from the repo root.

---

## The 90-second walkthrough (tell this story)

> "GOED's existing site is a library — comprehensive but not personalized.
> We built **Startup State**: one app, four interconnected products — Journey, Navigator, Map, Talent."

1. **Land on `/`** — point at the headline, the stat strip (213 / 220 / 6), and the founder-journey card row. Say: *"This is the spine: 19 concrete steps from idea to exit, codified by GOEO. Click any stage to drill in."*

2. **Click the "Starting my business" card → lands on `/journey#starting`.**
   - 9 steps with deep links to startup.utah.gov canonical pages.
   - Say: *"Every existing GOEO resource page is one click deep. Nothing is hidden behind navigation theater."*
   - Hit "See programs matched to this stage" → drops the user into the Navigator with stage prefilled.

3. **In `/navigator`, click "Demo as Marcus"** (or open via persona switcher dropdown).
   - Marcus is the veteran in Northern Utah doing custom manufacturing.
   - Top result is **VBRC Utah** — Veteran Business Resource Center.
   - Point at the chips: "For get first customers", "Veteran".
   - Say: *"The matching algorithm respects the bounty's data-quality reality — we re-tagged the noisy industries column with Claude Haiku for ~$0.20 so the industry filter actually means something now."*

4. **Switch persona to Maria** (rural agriculture, woman-owned).
   - Watch the result cards re-shuffle live; LiaLaunch + SBA come up with "Women-owned" chips.
   - Say: *"Same engine. Same six fields. Different founder, materially different recommendations."*

5. **Click "View matching startups on the map"** above the result list.
   - Map flies to a filtered view (sector + region from Maria's persona). Filter chips at top show the active filters.
   - Logos are baked into the map markers via a same-origin favicon proxy — no CORS dance, no clipping.
   - Say: *"Same persona, two halves of the app. The investor surface."*

6. **Open "Ask the Navigator" (bottom-right floating CTA) on the map page.** Type: *"Find me bio companies that are hiring."*
   - Streaming Claude tool-call: `applyMapFilters({sector:["BioMedical"], hiring:true})`.
   - URL updates in place; the map re-filters; a "Map filtered: 7 BioMedical · hiring" pill appears in the chat.
   - Say: *"This is tool use, not a chatbot. Claude has read access to the full startup list AND write access to the URL. Same six filter dimensions a human can manipulate."*

7. **Click any individual marker → slide-over with company detail.**
   - Photo gallery (if present), open-roles count from careers URL, claim CTA.
   - Click "Claim this listing".
   - Show the email-on-domain explainer ("must be at @alphamountain.ai").
   - Type a wrong-domain email → rejection. Type a right-domain email → "Check your inbox."
   - Say: *"Real verification, not a manual queue. Magic link to an email at the company's website domain."*

8. **Open `/admin` (footer link).**
   - Audit log shows every is_hiring change (false → true diffs visible).
   - Claim queue shows the alphaMountain pending request you just made.
   - Say: *"Tamper-evident paper trail for GOED — required by the bounty for self-service."*

9. **Close**: *"Native brand language end-to-end — topographic patterns, real Startup State + GOEO logos, Bring it Brand voice. Single Next.js + Supabase + Mapbox + Claude stack. Production-ready handoff."*

---

## If asked specific questions

**"How does this scale?"**
Vercel Fluid Compute + Supabase Postgres. The Navigator is fully client-side once data loads (213 + 220 rows = ~150KB). The Map is GeoJSON + Mapbox vector tiles — no server work. Claude Haiku is ~$0.001/chat turn. The same architecture handles 10× the data without code changes.

**"What about jobs / photos?"**
Map cards surface open-role counts auto-extracted from each company's careers URL. Photo galleries live in Supabase Storage with path-based RLS — owners can upload after they've verified their domain via the claim flow.

**"Could non-technical staff edit content?"**
Three ways: (1) GOED uses Supabase Studio (the row-level UI) for resource updates; (2) Owners self-serve via the claim flow; (3) the admin page exposes a queue of pending claims for one-click approval.

**"Why not a chatbot only?"**
The bounty mentioned chatbot as one option. We chose hybrid — deterministic smart form as the spine (so all 6 test personas resolve correctly), AI layered on top for follow-up depth AND filter manipulation via tool use. AI is an enhancement, not a single point of failure.

**"How was Industry tagging cleaned?"**
Original data: ~85% of resources tagged with all 10 industries. We sent each description to Claude Haiku 4.5 with a strict classifier prompt → got back 0-3 narrow industry tags per resource. ~$0.20 total. CONTEXT.md and ADR-0001 document the data-quality findings.

**"How was revenue / founding-year filled in?"**
Two-pass seed (`scripts/seed-revenue-founded.ts`). Pass 1 deterministic — revenue bucket inferred from (funding stage, headcount band) using conservative mappings. Pass 2 web-search — Claude Haiku 4.5 with the built-in `web_search_20250305` tool classifies founding year per company from public sources, leaves null when not confident.

---

## Backup: if the network goes down at the venue

- Open the repo locally. `pnpm dev` runs against the same Supabase prod data.
- Ensure `.env.local` has all the values from the dashboard.

---

## Submission

Hand over:
1. The live URL: https://startup-state-opal.vercel.app
2. The GitHub repo: https://github.com/craigcossairt/startup-state
3. The README.md — one-page write-up.
