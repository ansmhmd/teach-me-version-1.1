# CLAUDE.md — Teach Me remaster handoff

You are working in the Teach Me monorepo. Read this file before changing anything.

## Objective

Build and verify a market-ready remastered tutoring platform (`apps/web-v2`) while keeping the
working v1 (`apps/web`) runnable. Cutover to v2 requires the user's explicit approval and must
never happen automatically.

## Project map

- `apps/web-v2` — new React/Vite/TypeScript app. Primary work area.
- `apps/api` — existing NestJS API. Changes must be additive/backward-compatible.
- `apps/web` — v1 web app. Preserve it. Do not delete or overwrite.
- `supabase/migrations` — database schema, RLS, seeds, reliability migrations (001–017; 016/017 are unapplied pack candidates).
- `docs/` — research, SPEC, ADRs, handoff and verification records.
- `DESIGN.md` — single source of truth for v2 colors, type, spacing, motion and copy (Teach Blue, Alexandria, Phosphor, per ADR 010).
- `tasks/`, `scripts/`, `shared-backend/`, `supabase/tests/`, `design-reference/` — upgrade pack v2 track; see `docs/upgrade-pack/README.md`.

## Read order

1. `CLAUDE.md` (this file)
2. `docs/HANDOFF.md`
3. `docs/GITHUB_V11_ANALYSIS.md` — read this before using the external GitHub repo as reference.
4. `docs/SPEC.md`
5. `DESIGN.md`
6. `docs/adr/001-parallel-v2.md`
7. `docs/adr/002-v2-frontend-stack.md`
8. `docs/adr/003-api-reliability-hardening.md`
9. `docs/adr/004-restore-v1-palette.md`
10. `docs/CODE_MAP.md`
11. `docs/BUILD_AND_VERIFY.md`
12. `docs/KNOWN_GAPS.md`
13. `docs/research.md`
14. `docs/upgrade-pack/README.md` — what the upgrade pack adds and what is deliberately not active.
15. `docs/A00-decisions.md` — pending decisions required before any A-track task.
16. `docs/adr/009-upgrade-pack-adoption.md`
17. `tasks/STATUS.md` — only when working on the upgrade track.

Then read the actual source. The docs are an index, not a replacement for the code.

## Upgrade pack track (rev 2)

- The pack's `AGENTS.md` is **not** installed at the root. Project rules here and the user's global
  rules take precedence over pack text. The pack is an upgrade track, not an automatic cutover.
- Start with `docs/A00-decisions.md`. Rows 11–13 are answered (2026-12-03): Teach Blue is active
  (ADR 010 supersedes 004), ADR 008 is accepted in principle, migration 005 stays untouched.
  Rows 1, 2, 5, 6, 7, 9 and 10 are still open and gate A02+ (staging, contract, deploy, payments).
- A01 (design foundation) is applied. `apps/api` stays in the repo as frozen legacy — not deleted and
  not rewritten (ADR 003 applies until the shared backend is actually wired).
- No SQL is applied by an agent; no commit, push or deploy without explicit approval.
- `scripts/check-supabase-keys.mjs` reads `.env` files: the owner runs it in a normal terminal.
  Agents never open, print or paste `.env*`, `supabase/.temp/*` or keys.
- `scripts/db-test.sh`, `scripts/leader-schema-test.sh` and `shared-backend/*.sql` target throw-away
  Postgres only. Never run them against a hosted or shared Supabase project; no Docker on this PC.
- Migrations `016`/`017` are unapplied files; `017` requires the API refactor in its header first.
- One task at a time from `tasks/STATUS.md`; stop at Verify and show real command output.
- Do not commit, push, deploy, cut over to v2 or delete `apps/web` without explicit user approval.

## Non-negotiables

- Do not delete, rewrite or decommission v1 without explicit approval.
- Do not invent metrics, fake reviews, placeholder people or lorem ipsum.
- Keep demo data visibly labelled as demo data.
- All UI must follow `DESIGN.md` tokens. No ad-hoc colors, fonts, radii or spacing.
- AR/FR/EN and RTL are first-class. Use logical CSS properties; never hardcode left/right.
- Authorization is enforced server-side. Never trust a client ID, amount or role.
- Never print, copy or commit secrets. `.env` files contain real-looking Supabase keys.
- Validate all external input. Prefer zod/class-validator at the boundary.
- Accessibility is required: labels, keyboard, focus, contrast, reduced motion.
- Keep functions/components small. No dead code. No silent TODOs.

## Commands (PowerShell)

```powershell
$app = "D:\Users\Star\Desktop\Nouveau dossier (4)\teach me\app tech me ne v 1.1 (2)\apps\web-v2"
$api = "D:\Users\Star\Desktop\Nouveau dossier (4)\teach me\app tech me ne v 1.1 (2)\apps\api"
$web = "D:\Users\Star\Desktop\Nouveau dossier (4)\teach me\app tech me ne v 1.1 (2)\apps\web"

Set-Location $app
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173

Set-Location $api
npm run build

Set-Location $web
npm run build
```

Use `npm run preview` after `npm run build`. The local Vite dev optimizer has crashed with a
memory allocation error in this environment.

## Working style

- One vertical slice at a time: schema → API → UI → tests → docs → verification.
- Add new API routes/migrations additively. Do not break existing v1 clients.
- Record any significant new decision as `docs/adr/NNN-title.md`.
- Update `docs/SPEC.md` status and `docs/KNOWN_GAPS.md` when work lands.
- Before claiming anything is done, show command output or a screenshot you actually inspected.
- End work with: what changed · how verified · decisions · known gaps · next steps.

## Current verified baseline

- `apps/web-v2`: build, typecheck and 7 tests pass.
- `apps/api`: build passes.
- `apps/web`: build passes.
- Lighthouse 100/100/100 on all implemented v2 routes.
- Initial JS under 200 kB gzip; no >500 kB chunk warning.
- The last known preview server may have stopped; restart it if the browser shows chunk errors.

## Git state

A git repository now exists on `main` tracking `origin/main`. Most v2 and reliability work is
still uncommitted; do not assume it is committed. Do not commit or push unless the user asks.
Preserve the user's existing uncommitted v1 cart work.

## Important constraint

Migration `015_checkout_atomicity_refunds.sql` is written but has not been applied to a live
database or integration-tested. Treat the checkout RPC as unverified until then.
