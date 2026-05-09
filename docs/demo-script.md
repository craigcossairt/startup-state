# Live demo script — Startup State

**Submission deadline:** 2026-05-09, 14:00 MT
**Live URL:** https://startup-state-opal.vercel.app
**Repo:** https://github.com/craigcossairt/startup-state

---

## Pre-demo checklist (run on the morning of)

- [ ] Open https://startup-state-opal.vercel.app in a fresh browser window — it should load fast.
- [ ] Test the persona switcher: click "Demo as" → click each of the 6 personas → verify the form auto-fills and results re-shape. ~30 seconds.
- [ ] Open `/map`. Check markers render. Click any marker; the slide-over should appear.
- [ ] Open `/admin`. Confirm the audit log entries are still there.
- [ ] Open the floating "Ask the Navigator" CTA. Fire off "Which of these is the easiest to start with?" — wait for the streaming reply.
- [ ] Confirm the Mapbox token is still valid (free tier is generous; should be fine).

If anything is broken, rerun `vercel deploy --prod --yes` from the repo root.

---

## The 90-second walkthrough (tell this story)

> "GOED's existing site is a library — comprehensive but not personalized.
> We built **Startup State**: one app, two interconnected products."

1. **Land on `/`** — point at the headline ("Find what you need in under two minutes"), the stat strip (213 / 220 / 6), and the persona cards row. Say: *"Six judges' test personas; let me prove the system works against them."*

2. **Click "Demo as Marcus"** (or open via persona switcher dropdown).
   - Marcus is the veteran in Northern Utah doing custom manufacturing.
   - Top result is **VBRC Utah** — Veteran Business Resource Center.
   - Point at the chips: "For get first customers", "Veteran".
   - Say: *"The matching algorithm respects the bounty's data-quality reality — we re-tagged the noisy industries column with Claude Haiku for ~$0.20 so the industry filter actually means something now."*

3. **Click "Ask the Navigator"** (bottom-right floating CTA). Pick a suggestion — *"What veteran-specific programs should I prioritize?"*
   - Streaming Claude answer cites VBRC + STRIVE + Veteran-Owned Registry **by name from the actual list** — never invents.
   - Say: *"The system prompt grounds it on the founder's persona AND the top 25 currently-filtered resources. Hallucination floor is the LLM saying 'I'm not sure' — never inventing."*

4. **Switch persona to Maria** (rural agriculture, woman-owned).
   - Watch the result cards re-shuffle live; LiaLaunch + SBA come up with "Women-owned" chips.
   - Say: *"Same engine. Same six fields. Different founder, materially different recommendations."*

5. **Click "View matching startups on the map"** (above the result list).
   - Map flies to a filtered view (sector + region from Maria's persona).
   - Filter chips at top show the active filters.
   - Say: *"Same persona, two halves of the app. The investor surface."*

6. **Click "Hiring" filter chip.**
   - 30 of 220 startups remain. Hiring markers have a soft green halo.
   - Click any individual marker → slide-over with company detail, claim CTA.

7. **Click "Claim this listing".**
   - Show the email-on-domain explainer ("must be at @alphamountain.ai").
   - Type a wrong-domain email → rejection. Type a right-domain email → "Check your inbox."
   - Say: *"Real verification, not a manual queue. Magic link to an email at the company's website domain."*

8. **Open `/admin` (footer link).**
   - Audit log shows every is_hiring change (false → true diffs visible).
   - Claim queue shows the alphaMountain pending request you just made.
   - Say: *"Tamper-evident paper trail for GOED — required by the bounty for self-service."*

9. **Close**: *"Native brand language, ~14h of build time, single Next.js + Supabase + Mapbox + Claude stack. Production-ready handoff."*

---

## If asked specific questions

**"How does this scale?"**
Vercel + Supabase Postgres scales horizontally. The Navigator is fully client-side once data loads (213 + 220 rows = ~150KB). The Map is GeoJSON + Mapbox vector tiles — no server work. Claude Haiku is ~$0.001/chat turn.

**"What about jobs / photos?"**
Edit form has a careers URL field that surfaces as "View open roles →" on the map. Photo galleries are scaffolded in Supabase Storage + a startup_photos table; UI is the next stretch.

**"Could non-technical staff edit content?"**
Two ways: GOED uses Supabase Studio (the row-level UI) for resource updates. Owners self-serve via the claim flow.

**"Why not a chatbot only?"**
The bounty mentioned chatbot as one option. We chose hybrid — deterministic smart form as the spine (so all 6 test personas resolve correctly) with the AI layered on top for follow-up depth. AI is an enhancement, not a single point of failure.

**"How was Industry tagging cleaned?"**
Original data: ~85% of resources tagged with all 10 industries. We sent each description to Claude Haiku 4.5 with a strict classifier prompt → got back 0-3 narrow industry tags per resource. ~$0.20 total. CONTEXT.md and ADR-0001 document the data-quality findings.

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
