#!/usr/bin/env bash
# Builds an APPROXIMATION of the leader's schema on a throw-away local Postgres and runs the shared-backend suite.
# Approximation because his migrations cannot rebuild the schema alone (they assume tables that only exist in complete_schema.sql).
# The authoritative check is the same suite run against a `supabase db dump` of his STAGING project (task A03).
# Usage: scripts/leader-schema-test.sh <path-to-leader-repo-v1.1>      (needs Docker, or PGURL pointing at an empty LOCAL db)
set -euo pipefail
cd "$(dirname "$0")/.."
LEADER="${1:?path to the leader repo (the folder that contains supabase/migrations)}"
[[ -d "$LEADER/supabase/migrations" ]] || { echo "no supabase/migrations in $LEADER" >&2; exit 2; }
if [[ -z "${PGURL:-}" ]]; then
  docker rm -f tm-leader-test >/dev/null 2>&1 || true
  docker run -d --name tm-leader-test -e POSTGRES_PASSWORD=pw -p 54998:5432 postgres:16 >/dev/null
  trap 'docker rm -f tm-leader-test >/dev/null 2>&1 || true' EXIT
  for _ in $(seq 1 30); do pg_isready -h 127.0.0.1 -p 54998 -U postgres >/dev/null 2>&1 && break; sleep 1; done
  PGURL="postgres://postgres:pw@127.0.0.1:54998/postgres"
fi
case "$PGURL" in
  *@127.0.0.1:*|*@localhost:*|postgres:///*|*@/*) ;;
  *) echo "REFUSING to run destructive tests against a non-local database." >&2; exit 3;;
esac
q()  { psql "$PGURL" -X -q -v ON_ERROR_STOP=1 -f "$1"; }
qt() { psql "$PGURL" -X -q -f "$1" 2>&1 | grep -c ERROR || true; }   # tolerant replay
q supabase/tests/00_local_supabase_stub.sql
q shared-backend/tests/05_leader_stub_extra.sql
q "$LEADER/supabase/complete_schema.sql"
for f in "$LEADER"/supabase/migrations/*.sql; do echo "replay $(basename "$f"): $(qt "$f") tolerated errors"; done
# second pass picks up objects that failed only because of ordering
for f in "$LEADER"/supabase/migrations/*.sql; do qt "$f" >/dev/null; done
q shared-backend/S01_safe_hardening.sql
q shared-backend/tests/20_leader_schema_attacks.sql
