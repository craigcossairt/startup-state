# 0002 — Merge Journey + Navigator into the Playbook

**Status:** Amended 2026-05-09 (Round 11 pivot — see "Round 11 amendment" below)
**Originally accepted:** 2026-05-09 (Round 10 grill, Q1–Q12)
**Decided in:** in conversation with the bounty owner
**Affects:** `/journey`, `/navigator`, `/map`, `/talent`, `/playbook`, `Persona.stage`

---

## Context

The original Round 7 build had two separate products:

- `/journey` — a static 19-step lifecycle with cards linking out to `startup.utah.gov`
- `/navigator` — a 6-field persona form returning a flat list of GOEO programs

This split fought the bounty's actual ask ("personalization is everything"). Three problems:

1. **Founders don't self-identify by `Idea / Pre-revenue / Early revenue / Scaling / Mature`** — that's corporate-speak. They self-identify by *lifecycle* ("I'm thinking of starting a business" / "I'm growing my business"). The Navigator's form-first IA was rejected by real founders.
2. **The Journey was a pass-through** to `startup.utah.gov`. The whole point of the bounty is to *replace* that site, not relink to it. Every external click is a lost opportunity to deliver value.
3. **The Persona's `stage` field was double-duty** (lifecycle AND financial maturity), conflicting with `Persona.revenue` which is purely financial.

The judge of this bounty has explicitly told us the *winning solution gets implemented onto the production site*. So the architecture has to be right *long-term*, not just demo-ready.

## Decision

**Replace `/journey` and `/navigator` with a single new product, `/playbook`**, in which:

1. **Lifecycle stage is the front door.** The 4-stage system (Thinking / Starting / Growing / Closing) replaces the 5-value persona stage. The persona refactor remaps `Idea → Thinking`, `Pre-revenue/Early revenue → Starting/Growing`, `Scaling → Growing`, `Mature → Closing/Growing` based on the persona's intent.

2. **Each step is its own URL.** `/playbook/<stage>/<step>` is canonical. SEO-indexable, deep-linkable, GOED-staff-editable per step, and survives the inbound link graph from external sites.

3. **AI synthesis is the architecture, not the decoration.** Every step page is *written for the reader* by Claude Haiku 4.5 — grounded on (a) the GOEO canonical body content, (b) the reader's persona, (c) 8–12 step-relevant programs from the existing matcher. Claude picks 2–4 to cite inline. Output is cached on `(step_id, persona_hash)` in `playbook_synthesis`; cache miss streams via SSE.

4. **Canonical content is owned, not synced.** The 19 step bodies were one-shot crawled from `startup.utah.gov` (cheerio + Claude normalization) into `journey_step_canonical`. After the migration, GOED staff edit the table directly via Supabase Studio / admin UI. There's no scheduled re-crawl — we *are* the upstream now.

5. **Persona capture is sticky and natural-language-first.** The persona bar lives at the top of every Playbook page. Empty state: a single text input ("Tell us about your business in one sentence") + Personalize button. Submit hits `/api/playbook/infer-persona` (Claude maps NL → strict-validated persona enum with "?" pills for missing fields). Filled state: chip strip summary + Edit + Clear. URL params + localStorage round-trip.

6. **Progress is tracked in localStorage**, not auth. `completedStepIds[]` + `lastVisitedStepId` survive across visits per-device. The /playbook landing surfaces "Resume where you left off" + per-stage progress badges. Migration to a Supabase `playbook_user_progress` table is a phase-2 enhancement once auth is real.

7. **Old routes 301 to the new IA**: `/journey → /playbook`, `/navigator → /playbook` (with persona params preserved via query-string passthrough).

8. **Discoverability is treated as a first-class concern.** `robots.txt` explicitly allows GPTBot / ClaudeBot / PerplexityBot. `sitemap.xml` is generated dynamically from `journey_step_canonical`. Every step page has Article-schema JSON-LD + canonical URL + OG metadata. A `llms.txt` directory file describes the structure for AI agents in the [llms.txt](https://llmstxt.org) format.

## Consequences

### Wins
- The bounty's "personalization is everything" insight is now load-bearing in the architecture, not bolted on.
- Each step page is a real, indexable, shareable resource page — solving the "founder discovers via Google or ChatGPT" use-case the legacy site couldn't.
- `Persona.stage` and `Persona.revenue` are now orthogonal (one lifecycle, one financial), eliminating the conflation that caused the original 5-stage system to do double duty.
- `/playbook/<stage>/<step>` URLs match how `startup.utah.gov` already structures things — inbound link graph survives.
- The matching algorithm's value compounds: it scores 213 programs against persona, then we filter by step-topic, then Claude picks contextually — every layer adds signal.

### Costs
- Two routes (`/journey`, `/navigator`) are gone. Inbound deep-links survive via 301, but anchored deep-links to `/journey#starting` collapse to `/playbook` landing (the user picks the stage there). Acceptable: anchor-deep-links are a small minority of inbound traffic.
- The persona's `stage` field migrated from 5 values to 4. Demo personas were remapped (one-time, low-risk). Any code that referenced `"Idea" | "Pre-revenue" | "Early revenue" | "Scaling" | "Mature"` had to change. The `lib/startup.ts` `StageEnum` (funding stages: Idea / PreSeed / Seed / SeriesA / ... / Bootstrapped) is unchanged — it represents company funding stage, not persona lifecycle.
- AI synthesis cost: ~$0.005 per cache miss × ~1900 worst-case hashes = ~$10/year. Trivial. Pre-warming the 19 general + 19×6 demo combos costs ~$0.65 once.
- Cache invalidation strategy: when GOED staff edit a canonical step, we cascade-invalidate `playbook_synthesis` rows for that `step_id`. Currently triggered manually; could be a Postgres trigger.

### Alternatives considered

- **B (Q3): per-step wizard with "next step / done" advance.** Rejected: optimizes for retention via auth, but we don't have logged-in users.
- **C (Q3): step grid with click-to-expand on the same page.** Rejected: not deep-linkable, not SEO-indexable per step, not editable per step.
- **B (Q1): persona form as the entry point.** Rejected: fights how founders self-identify; corporate-speak.
- **B (Q2): one canonical synthesis per step, no per-persona variation.** Rejected: throws away the "personalization is everything" insight.
- **C (Q2): mirror startup.utah.gov verbatim.** Rejected: loses the bounty-winning differentiator.
- **C (Q5): derive journey-stage from persona-stage at runtime.** Rejected: leaves two stage systems in the code forever.

## Round 11 amendment — personalization moves from page to chat

After shipping Round 10, the bounty owner noted that the per-step
AI synthesis felt redundant: the user had already entered their
persona, the step page already had canonical content, and an AI
rewrite of the same material on top didn't add enough new value to
justify the redundancy. They proposed centralizing the AI moment in
the navigator chat instead.

### Round 11 decision (Q1, Q2 of the second grill)

Yes to the pivot. Per-step synthesis is removed. Personalization is
now session-scoped via the chat (which lives in the root layout, so
it persists across navigation between Playbook + Map + Careers).

Concrete changes:

1. **`StepSynthesisPanel` deleted; `/api/playbook/synthesize` deleted; `playbook_synthesis` table dropped.** The 134 cache rows we pre-warmed in Round 10 M4.d are gone.
2. **Step pages render `StepMatchedPrograms`** instead — a deterministic, persona-aware panel that uses the existing `matchResources()` scorer + a step→Topic filter. No Claude call. Re-scores client-side on persona change.
3. **The NL input on `/playbook` landing seeds the FAB chat.** On `acceptInference`, a `playbook-ask-with-seed` CustomEvent dispatches to the FAB. The FAB opens and `sendMessage()`s the user's NL sentence as their first message. The assistant's system prompt is strengthened to require a `suggestNextStep` tool call in this scenario.
4. **`goToPlaybookStep` and `suggestNextStep` no longer auto-navigate.** They render as "Take me there →" chip-buttons inside the assistant's bubble; the user clicks deliberately. URL persona params forward.
5. **Persona changes during an active chat thread** insert a `PersonaUpdateBanner` into the message stream rather than resetting context. Fixes the chat-vs-persona drift bug from the Round 11 report.
6. **Suggested prompts are persona-aware** ("What should I do this week?", "Are there programs specifically for veteran founders?") instead of VC-jargon ("SBIR/STTR routes…"). Also adapt to whether the user's on `/playbook`, `/startups`, or `/careers`.

### Why pivot

The redundancy argument is real: a step page with both a synthesized "for you" body AND the canonical body is double-content; users skim past one. Centralizing personalization in the chat:

- Removes the redundancy on step pages (canonical content + matched programs is enough to read);
- Makes personalization SESSION-scoped, not page-scoped — the same chat thread follows the user from /playbook landing → step pages → /startups → /careers;
- Eliminates the chat-vs-page-synthesis drift problem (one source of personalization truth, the chat);
- Recovers the AI-cost we'd budgeted for synthesis (~$10/year going forward).

### What we lost

- The "the page rewrote itself for you" demo moment is gone. Mitigated by the chat-driven flow being its own demo moment ("type a sentence → chat opens → recommends a step → click → navigate" reads as an even cleaner AI use-case).
- Anonymous, non-chat-using visitors get a less personalized experience on step pages. The matched-programs panel does still personalize when persona is set, just less dramatically.

### Trade-offs vs. status-quo amendment

We could have left synthesis + just fixed the drift. Rejected because:
- Round-trip latency on cache miss was a real cold-load tax we couldn't fully eliminate;
- Two AI surfaces (per-page synthesis + chat) competing for attention is more confusing than one (chat);
- The user's lived experience clearly preferred the chat-driven flow.

## File map

- New: `src/app/playbook/page.tsx`, `src/app/playbook/[stage]/page.tsx`, `src/app/playbook/[stage]/[step]/page.tsx`
- New: `src/app/api/playbook/infer-persona/route.ts` (`/synthesize` was deleted in Round 11 amendment)
- New: `src/components/playbook/*` (persona-bar, step-card-link, step-matched-programs, step-complete-toggle, step-nav-footer, resume-banner, stage-card-link). `step-synthesis-panel` was deleted in Round 11 amendment.
- New: `src/lib/playbook.ts`, `src/lib/playbook-progress.ts`, `src/lib/markdown.ts`, `src/lib/step-topics.ts`
- New tables: `journey_step_canonical` (`playbook_synthesis` was created in Round 10 then dropped in Round 11 amendment)
- New: `src/app/robots.txt/route.ts`, `src/app/sitemap.xml/route.ts`, `src/app/llms.txt/route.ts`
- New scripts: `scripts/crawl-journey-pages.ts`, `scripts/warm-playbook-cache.ts`, `scripts/geocode-startups.ts`
- Modified: `src/lib/persona.ts` (STAGES enum: 5 → 4), `src/lib/matching.ts` (STAGE_TOPICS keys), `src/components/nav.tsx` (Playbook label), `src/middleware.ts` (301 flips), `src/components/global-ask-panel.tsx` (cross-product tools)
- Removed: `src/app/journey/`, `src/app/navigator/`, `src/components/navigator/`
