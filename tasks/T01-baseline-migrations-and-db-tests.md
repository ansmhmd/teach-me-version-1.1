> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T01 — Land repaired migrations and the DB test suite

Context: migrations 001–015 could not replay on an empty database (F9). The pack already contains the repaired
`005_schema_enrichment.sql`, new `016_security_hardening.sql`, `017_lock_data_api_writes.sql`, `supabase/tests/*`,
`scripts/db-test.sh`, `.github/workflows/ci.yml`.

## Steps
1. Branch `upgrade/T01`. Confirm the pack files are in place (do not edit 016/017 or the tests).
2. Do NOT apply 017 anywhere yet (it is only safe after T03). Keep the file; CI replays it on a scratch DB, which is fine.
3. Fix `003_seed.sql` and `007_seed_update.sql` into `supabase/seed.sql`: (a) valid UUIDs only (current `t1000000-…` ids are
   not UUIDs), (b) create the `auth.users` rows first (use `INSERT INTO auth.users (id, email, ...)` with fixed uuids, local/staging only),
   (c) clearly labelled demo tutors with no fabricated reviews, (d) idempotent (`ON CONFLICT DO NOTHING`).
   Move the old seed files to `supabase/legacy/`. Seeds must never run in production.
4. Commit the workflow and let CI run (push the branch). If you cannot push, say so.

## Verify
- CI job `db` is green (paste its log tail), showing `ALL DB SECURITY TESTS PASSED` and 29 `pass` lines.
- `supabase/seed.sql` loads on a scratch DB after migrations: `psql ... -f supabase/seed.sql` exits 0 (local DB only).
