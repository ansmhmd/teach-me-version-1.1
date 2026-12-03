# ADR 009 — Adopt upgrade pack v2 as a gated upgrade track

Status: accepted · Date: 2026-12-03 · Supersedes: nothing · Amends: 001–004 only by the gates below

## Context

`teach-me-upgrade-pack-v2.zip` (revision 2) was supplied by the user. It contains a reviewer's
findings, 25 task files, security SQL for the leader's schema, DB/CI scripts, design references and
a replacement `DESIGN.md`/`tokens.css`. Several instructions in the pack conflict with decisions the
user already made in this repository (explicit palette restoration, additive API, applied migrations,
no commits without approval). Blindly unzipping it over the repo would overwrite those decisions and
break working code.

## Decision

1. The pack is adopted as a **planning, QA and reference track**, not as an automatic cutover.
   `tasks/`, `scripts/`, `shared-backend/`, `supabase/tests/`, `design-reference/`,
   `docs/LEADER_ALIGNMENT.md`, `docs/UPGRADE_PLAN.md`, `docs/adr/005`–`008`, migrations `016`/`017`
   and an adapted `.github/workflows/ci.yml` are added to the repository.
2. `AGENTS.md` from the pack is **not** installed at the repo root. Project rules remain in
   `CLAUDE.md` and the user's global rules. The pack's useful safety rules are summarised there.
3. ~~`DESIGN.md`, `apps/web-v2/src/styles/tokens.css` and ADR 004 remain in force.~~ **Amended
   2026-12-03:** A00 row 11 was answered "switch". ADR 010 supersedes ADR 004 and the pack's Teach
   Blue `DESIGN.md`, tokens, fonts, icons and brand kit are active in `apps/web-v2`. The indigo
   originals stay preserved under `docs/upgrade-pack/conflicting-originals/` for rollback.
4. `supabase/migrations/005_schema_enrichment.sql` is **not** replaced: it is already applied and
   applied migrations are never edited. A replay fix, if needed, is a new forward migration.
   The CI `db` job from the pack is omitted until a disposable replay of the unmodified chain passes.
5. ADR 008 was accepted in principle on 2026-12-03 (A00 row 12). No architecture cutover happens
   from this pack: `apps/api` remains in the repo untouched as frozen legacy, v1 remains runnable
   (ADR 001), and no SQL is applied to a hosted database by an agent. The actual cutover needs the
   staging clone (A00 row 2) and the leader's schema contract (A00 rows 1 and 6).
6. Migrations `016` and `017` are unapplied files. They are candidates for the legacy schema and
   require an owner-approved disposable replay; `017` additionally requires the API refactor described
   in its header before it can be applied anywhere.
7. Work proceeds one task at a time from `tasks/STATUS.md`, starting at A00 (decision sheet only).
   No commit, push, deploy, key read or destructive SQL is performed by the agent without approval.

## Consequences

Positive: the reviewer's verified findings and tests are available in-repo; CI gains v2/API/v1/secrets
gates without a likely-failing DB job; conflicts are visible and explicitly gated.
Negative: the pack's idealised rev2 end state is not active yet; A00 answers are required before A01,
A03 and any design/backend switch. Rollback: delete the adopted folders and this ADR; no source code
or applied migration was changed.

## Verification of this decision

`git status --short` shows only added files plus the targeted documentation edits; no existing
source file, applied migration or design token was overwritten. Build/typecheck/test commands were
run after integration and are recorded in the final report.
