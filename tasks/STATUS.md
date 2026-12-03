# Task status after alignment with the leader's app (revision 2)

Run order now: **T00 → A00 → A01 → A02 → A03 → A04 → A05 → A06 → A07 → A08 → A09**, with T08–T13 interleaved where noted.
Read `docs/LEADER_ALIGNMENT.md` and `docs/adr/008-shared-backend-leader-contract.md` first.

| Task | Status | Note |
|---|---|---|
| T00 preflight, keys, backup | **keep** | also covers the leader's keys: run the key script against the web env only; never ask for the leader's secrets |
| T01 baseline migrations + db tests | **superseded** by A03 for the shared project; keep only as legacy CI for `apps/api` if that code is kept | never apply 001–017 to the shared project |
| T02 Supabase backbone | **modify** | project = the leader's (staging first); set Auth redirect URLs for the web domain; email templates from `design-reference/email/`; storage buckets already exist in his schema |
| T03 API data-access refactor | **superseded** | no API project on the release path |
| T04 API correctness | **superseded** | the equivalent rules move into RPCs: A03 |
| T05 payments (NestJS) | **superseded** by A05 | Edge Function + credits |
| T06 `/api/v2` + health | **superseded** | web reads through supabase-js and views/RPCs; health = static `/health.json` + Supabase status |
| T07 v2 core loop | **superseded** by A04–A08 | |
| T08 front-end hardening | **keep** | after A01/A02; demo-mode fail-closed, SW fix (merge with push), SEO prerender, CSP (add Supabase + Jitsi + Chargily origins) |
| T09 testing | **modify** | RLS/RPC tests against the real dump replace API tests; Playwright covers cross-client scenarios (A09) |
| T10 CI/CD | **keep** | drop the `api` and `db` jobs unless legacy is kept; add `shared-backend` job when the leader's repo is reachable |
| T11 Vercel deployment | **modify** | one project (`apps/web-v2`); no API project; envs are `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_*` flags only |
| T12 observability/ops | **keep** | Supabase logs + Sentry for web; Edge Function logs |
| T13 security/privacy/legal | **keep** | adds: minors, tutor ID documents (private bucket + retention) |
| T14 growth backlog | **keep** | |
| RELEASE | **modify** | add: S01 applied on production, S02 gated step, leader sign-off |
| A00–A09 | **new** | see files |
| A00 decisions | **answered (partial)** 2026-12-03 | rows 11/12/13 answered; rows 1, 2, 5, 6, 7, 9, 10 still open and gate A02+ |
| A01 design foundation | **done** 2026-12-03 | Teach Blue + Alexandria + Phosphor + brand kit + PWA icons/OG; typecheck, 7/7 tests, build, 169.0 kB gzip budget, 16 screenshots (AR/FR/EN × 4 viewports + tutors/style-guide/dark). See `docs/CHANGELOG.md` and `docs/adr/010-teach-blue-palette.md`. |
| A02 auth screens | **next** | blocked only by design work, not by SQL. Must match `design-reference/login/*.png`; needs A00 row 5 (domain) only at deploy time. |
