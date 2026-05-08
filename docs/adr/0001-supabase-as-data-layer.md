# ADR-0001: Supabase as the data layer

**Status:** Accepted
**Date:** 2026-05-08

## Context

The bounty has three intertwined data requirements:

1. **Non-technical content updates without redeployment** — GOED staff must be able to add/edit *Resources* and *Startups* live.
2. **Self-service profile claim flow with basic verification** — Owners must claim a *Startup* listing and edit it; we must verify they're entitled to.
3. **Photo gallery** for Startup profiles — implies blob storage.

The hackathon timeline is ~14 working hours.

## Options considered

- **Supabase** (Postgres + Auth + Storage + RLS)
- **Airtable** as source of truth, with a public form for claims
- **Static JSON in repo + Google Sheets sync** for hot edits, separate Sheets-backed claim form
- **Notion** as source of truth (Notion MCP is available)

## Decision

Adopt **Supabase** as the single data layer for Resources, Startups, claim requests, users, and the audit log. Photo gallery uses Supabase Storage. Claim verification uses Supabase magic-link auth, scoped to email addresses on the company's website domain.

## Consequences

**Positive**
- Real verification (magic link to `<x>@<companydomain>`) is impossible with Sheets/Airtable/Notion without bolting on a separate auth provider. With Supabase it's first-class.
- One service for DB + Auth + Storage. One set of credentials. One client SDK.
- Postgres triggers give us the `startup_audit_log` for free — covers the "rogue employee" edge case at near-zero implementation cost.
- RLS lets us model "pending claim → admin approves → goes live" without an admin app.
- Supabase MCP is already wired into this session — we can scaffold tables and inspect data without leaving the editor.

**Negative**
- "Non-technical content updates" requires GOED staff to use Supabase Studio (a row-editor UI) rather than a tool they already know like Sheets. Studio is genuinely simple, but unfamiliar.
- Free-tier project pauses after 7 days of inactivity. **Acceptable for the hackathon demo** — if we win the bounty, the state engagement covers production hosting.
- Default email sender is rate-limited; fine for demo, would swap for Resend/SendGrid in production.

**Rejected because:**
- Airtable: claim flow has no real auth; profile photo gallery awkward.
- Sheets + JSON: claim verification effectively non-existent; doesn't satisfy "basic verification" honestly.
- Notion: same auth gap; runtime read latency without aggressive caching.
