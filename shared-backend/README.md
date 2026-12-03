# shared-backend — migrations for the leader's Supabase schema

These files are meant to be copied into the **leader's repo** (`supabase/migrations/`, with a timestamped name) after the leader reviews them. They are not part of the legacy 001–017 chain.

| File | Safe for the v1.1 app? | Status |
|---|---|---|
| `S01_safe_hardening.sql` | yes (derived from a scan of every direct table write in the app) | tested: 16 assertions, idempotent |
| S02 (task A03) | **no** until the app stops `select('*')` on `tutors` and writing tutors/reviews directly | to be written against the real dump |

Test: `bash scripts/leader-schema-test.sh /path/to/repo-v1.1` (Docker, or `PGURL=postgres://...@127.0.0.1:...` on an empty local DB). It refuses non-local databases.
Caveat: the schema it tests is an approximation; the same suite must pass on a dump of the leader's real staging database before production.
