## Workflow

- Active branch: `hackathon-build`. Pushes to `main` are hook-blocked; use feature branches and merge via PR.
- Deploy: `vercel deploy --prod --yes` (linked to `bloomdating/startup-state` Vercel project).
- Live URL: https://startup-state-opal.vercel.app

## Tooling quirks

- **pnpm 11 strict-builds**: `pnpm install` exits 1 if any deps have ignored build scripts. Approval lives in `pnpm-workspace.yaml` as `allowBuilds: { sharp: true, esbuild: true, unrs-resolver: true }` — NOT in `package.json` `pnpm.onlyBuiltDependencies`.
- **Shell pre-sets `ANTHROPIC_API_KEY=''`** (Claude Code guardrail), which blocks Node `--env-file` from loading the real key. For scripts that hit Anthropic directly: `unset ANTHROPIC_API_KEY ANTHROPIC_BASE_URL && node --env-file=.env.local --import tsx scripts/foo.ts`.
- **Anthropic Haiku rate limit** is 50 RPM. Throttle batch scripts to ~30 RPM (2s sleep between requests).

## Library version notes

- **AI SDK v6**: `convertToModelMessages` returns `Promise<ModelMessage[]>` — must `await`.
- **mapbox-gl 3.x**: `source.getClusterExpansionZoom(id, callback)` uses callback signature, not promise.
- **lucide-react@1.x**: many icons from 0.x removed (e.g. `Linkedin`). Verify with `node -e "console.log(Object.keys(require('lucide-react')).filter(k=>k.includes('X')))"` before importing.
- **Next.js 16 + Turbopack**: set `turbopack: { root: path.resolve(__dirname) }` in `next.config.ts` to silence workspace-root warning.
- **Tailwind v4** uses `@theme inline { ... }` in `globals.css`, not `tailwind.config.ts`.

## Codebase patterns

- URL is the source of truth for filter/persona state across pages — round-trip through `useSearchParams` + `personaToParams`/`paramsToPersona` (in `src/lib/persona.ts`). Never lift filter state above the URL.
- shadcn-style primitives are hand-rolled in `src/components/ui/`; do NOT run the shadcn CLI to add components.
- `cn()` (clsx + tailwind-merge) lives at `src/lib/utils.ts` — use for all className composition.
- Logo loading is multi-source: `<CompanyLogo>` cascades Clearbit → Google Favicon → initials. Don't bypass it.

## Supabase

- Project ID: `urezyzmurenwumtzzzxt` (org `bloomdating`, region us-west-1).
- The Supabase MCP `execute_sql` runs as the postgres role and bypasses RLS — use it for schema, seeding, and admin ops. The publishable key in client code does NOT bypass RLS.
- Service role key is in Vercel via the Vercel-Supabase integration; locally it's not in `.env.local`. The admin page uses `createSupabaseServiceClient()` which only works server-side.
- Free-tier Pro project pauses after 7 days of inactivity.
- Storage bucket `startup-photos` uses path-based RLS: only `auth.uid()` matching `startups.claimed_by` can write under `bucket://startup-photos/<startup_id>/...`.

## Agent skills

### Issue tracker

GitHub Issues at craigcossairt/startup-state, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context — `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
