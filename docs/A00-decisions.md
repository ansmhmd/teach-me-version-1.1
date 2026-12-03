# A00 — Decisions and access (prepared for owner + leader)

Prepared: 2026-12-03 from `tasks/A00-decisions-and-access.md` (upgrade pack v2).
Owner: Abderrahmane. Leader: maintainer of `mahdimerabti/teach-me-version-1.1` (`v1.1` branch).

**This is a decision sheet, not a decision.** Fill the Answer, Date and Owner columns, then paste it
back into the project. If row 1 is "no", stop: the A-track and `docs/adr/008` must be rewritten
before any further work.

## Pack questions

| # | Question | Pack default | Answer | Date | Owner |
| --- | --- | --- | --- | --- | --- |
| 1 | Is the leader's Supabase project the single shared backend for app + web? | yes | — | — | owner + leader |
| 2 | Create a staging clone from `supabase db dump` so the web can be built/tested without touching production? | yes (`teachme-staging`) | — | — | owner |
| 3 | Font: Alexandria (shipped in the app) or IBM Plex Sans Arabic + Plus Jakarta Sans (documented)? | Alexandria | — | — | owner + leader |
| 4 | Default language when nothing is stored? | AR | — | — | owner |
| 5 | Web domain and Vercel team/project name? | owner decides | — | — | owner |
| 6 | Who reviews/applies schema changes to the leader's repo (`main` is a 5-file stub; real work is on `v1.1`)? | leader reviews, owner applies, agent writes PRs | — | — | owner + leader |
| 7 | Desktop layout beyond the framed card (top-nav ≥1024px)? | yes | — | — | owner |
| 8 | Logo kit and fonts approved for the web? | yes | — | — | owner |
| 9 | Chargily: business account and test keys available? Which methods (EDAHABIA, CIB)? | test mode first | — | — | owner |
| 10 | Is the Android app being updated for S02 (explicit tutor columns, review RPC, PKCE-only OAuth, assetlinks)? Who and when? | leader, before S02 | — | — | leader |

## Conflicts found while integrating the pack (must be answered explicitly)

These are not in the pack's table. They come from comparing the pack with decisions already made in
this repository. Defaults keep the current, working project intact.

| # | Question | Safe default | Answer | Date | Owner |
| --- | --- | --- | --- | --- | --- |
| 11 | Palette: keep the restored v1 indigo/violet (`DESIGN.md`, ADR 004) or switch the web to the pack's Teach Blue (A01 step 2 deletes the current ramp)? | **Keep indigo/violet.** A switch requires a new ADR that explicitly supersedes ADR 004 and a UI re-verification pass. | **Switch to Teach Blue.** ADR 010 supersedes ADR 004; A01 applies the pack's `DESIGN.md`, tokens, fonts, icons, logo and PWA assets. Re-verification at 375/768/1280/1536 is part of A01. | 2026-12-03 | owner |
| 12 | Backend path: keep `apps/api` as the active, additive release path (ADR 003) or freeze it and adopt ADR 008 (web reads/writes the leader's Supabase directly)? | **Keep `apps/api` active** until row 1 is answered "yes" and ADR 008 is formally accepted. No API code is frozen or deleted by this pack. | **Adopt ADR 008 as the target architecture (accepted in principle).** The shared Supabase backend is the direction. Nothing is deleted: `apps/api` stays in the repo as frozen legacy and no SQL is applied by an agent. Staging clone, contract and RPC rewrites remain gated (rows 1, 2, 6). | 2026-12-03 | owner |
| 13 | Migration 005: the pack replaces the already-applied `005_schema_enrichment.sql` and its CI DB job depends on that patch. Keep 005 untouched or fix replay with a new forward migration? | **Keep 005 untouched.** If replay is broken, add a forward migration (018+) after a disposable replay proves it. CI's DB job stays disabled until then. | Default retained (not explicitly answered): 005 untouched, CI DB job disabled, forward migration 018+ only after a disposable replay. | 2026-12-03 | owner (default) |

## Session answers (2026-12-03)

The owner answered the three integration conflicts in the build session:

- **Row 11 — switch to Teach Blue.** Applied by `docs/adr/010-teach-blue-palette.md` and A01
  (`DESIGN.md`, `tokens.css`, Alexandria, Phosphor, brand kit, PWA icons, OG image).
- **Row 12 — adopt ADR 008 in principle.** The shared Supabase backend is the target architecture.
  `apps/api` stays in the repo untouched as frozen legacy; no SQL was applied and nothing was deleted.
- **Row 13 — safe default retained.** `005` untouched, CI DB job disabled, forward migration only
  after a disposable replay.

A01 also implements three pack defaults because the design foundation contains them: **row 3**
(Alexandria), **row 4** (default language Arabic, browser `fr`/`en` respected) and **row 8** (logo kit
and fonts used on the web). These still need the formal owner + leader tick at release; the code now
follows the pack.

Still open: rows **1, 2, 5, 6, 7, 9, 10**. Row 1's direction is accepted in principle (see row 12),
but the staging project from row 2 does not exist yet, so nothing can be integrated or tested against
the real schema.

## Access checklist (agent does not request or receive keys)

- [ ] Read access to the leader's repo; reference path supplied as `REFERENCE_DIR` (read-only).
- [ ] Supabase staging project created; project **ref** supplied (never keys).
- [ ] Auth redirect URLs, enabled providers and SMTP configured on staging.
- [ ] Owner (not agent) runs `node scripts/check-supabase-keys.mjs` in a normal terminal; exit code 0.

## Verify

Rows 11–13 have an answer, date and owner, so A01 (design foundation) is unblocked. Rows 1, 2, 5, 6,
7, 9 and 10 remain open: they gate A02+ (backend contract, staging, deployment, payments), not A01.
Row 1 answered "no" would still mean stop and rewrite ADR 008.
