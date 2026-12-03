# Upgrade pack v2 — integration record

Source: `D:\Downloads\teach-me-upgrade-pack-v2.zip` (revision 2, 2026-12-02, 100 entries).
Integrated: 2026-12-03. The original zip remains the immutable source; this folder explains what was
adopted into the monorepo and what was deliberately not adopted.

## Adopted (as-is)

| Path | Purpose |
| --- | --- |
| `tasks/` | Task files T00–T14, A00–A09, `STATUS.md`, `README.md`, `RELEASE.md`. One task per session. |
| `scripts/` | Key audit, bundle budget, DB replay helpers. See safety rules below. |
| `shared-backend/` | S01 safe hardening SQL + attack tests for the leader's schema. **Reference only; not applied.** |
| `supabase/tests/` | Pack DB test fixtures. **Not run against any hosted database.** |
| `design-reference/` | Brand kit, fonts, email templates, login screenshots. **Wired into `apps/web-v2` by A01** (2026-12-03): fonts in `public/fonts`, brand in `public/brand`, login screenshots are the auth reference. |
| `DESIGN.md` (root) | Teach Blue design contract. **Adopted by ADR 010**, which supersedes ADR 004. |
| `apps/web-v2/src/styles/tokens.css` | Teach Blue token **values** under the existing variable names; merged into the app's file, not copied over it. |
| `docs/LEADER_ALIGNMENT.md` | Rev 2 alignment rationale and findings. |
| `docs/UPGRADE_PLAN.md` | Reviewer's findings F1–F22 and rev 1 roadmap (historical context). |
| `docs/adr/005`–`008` | Reviewer ADRs. 005–007 are proposals; **008 was accepted in principle on 2026-12-03** (A00 row 12). |
| `supabase/migrations/016_security_hardening.sql`, `017_lock_data_api_writes.sql` | Unapplied candidates for the legacy chain. Added as files only. |
| `.github/workflows/ci.yml` | Adapted: pack's DB job removed because it depends on the patched 005 we did not adopt. |

## Deliberately NOT adopted

Originals are preserved in `docs/upgrade-pack/conflicting-originals/` with `__` instead of `/`.
The two files that OpenCode treats specially are suffixed `.reference` (`AGENTS.md.reference`,
`opencode.json.reference`) so they are never loaded as live instructions.

| Pack file | Why it was not applied | Governing rule |
| --- | --- | --- |
| `AGENTS.md` | Says "this pack wins" over project rules; would replace the user's global rules and our handoff contract. Its useful safety rules are summarised in `CLAUDE.md`. | User instruction: resolve conflicts, no surprises. |
| ~~`DESIGN.md` (Teach Blue)~~ | **Adopted 2026-12-03** — no longer a conflict. | `docs/adr/010-teach-blue-palette.md`. |
| ~~`apps/web-v2/src/styles/tokens.css` (Teach Blue)~~ | **Adopted 2026-12-03** as token values. | `docs/adr/010-teach-blue-palette.md`. |
| `supabase/migrations/005_schema_enrichment.sql` (patched) | Edits an already-applied migration; pack's CI DB job depends on it. | Never edit an applied migration. |
| `opencode.json` | Would auto-load pack instructions and change session behaviour. | Keep `CLAUDE.md` as the handoff entry point. |
| `OPENCODE_RUNBOOK.md` | Instructs unzipping over the repo root, which would overwrite the files above. | Kept as reference only. |
| `apps/web-v2/vercel.json`, `apps/api/vercel.json` | Deployment topology is an A00 decision; adding active Vercel config now would change deploy behaviour. | `tasks/A00-decisions-and-access.md`. |

## Safety rules for using the pack

1. `scripts/check-supabase-keys.mjs` reads `.env` files. **The owner runs it in a normal terminal.** Agents must never open or print `.env*`, `supabase/.temp/*` or any key.
2. `scripts/db-test.sh`, `scripts/leader-schema-test.sh` and `shared-backend/*.sql` are for throw-away Postgres only. **Never run them against a hosted or shared Supabase project.** No Docker here; use CI after the DB gate is enabled.
3. Migrations `016`/`017` are unapplied files. They fix reproduced defects in the legacy schema but are gated on the API refactor (see 017 header). Do not apply to staging/production without the owner's approval and a disposable replay.
4. ADR 008 (shared Supabase backend) is **accepted in principle** since 2026-12-03 (A00 row 12). `apps/api` stays in the repo as frozen legacy — not deleted, not rewritten — until the staging clone and the leader's schema contract exist. v1 stays runnable (ADR 001).
5. One task at a time. Read `tasks/STATUS.md`, then the single task file; stop at its Verify section; show real command output.

## Current position

A00 rows 11, 12 and 13 are answered (see `docs/A00-decisions.md`). A01 (design foundation) is applied:
Teach Blue tokens, Alexandria, Phosphor, brand kit, PWA icons/manifest and OG image in `apps/web-v2`.
Rows 1, 2, 5, 6, 7, 9 and 10 remain open and gate A02+ (staging, schema contract, deployment,
payments). No SQL is applied by an agent and nothing is committed, pushed or deployed.
