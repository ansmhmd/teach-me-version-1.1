#!/usr/bin/env bash
# Replays supabase/migrations on a throw-away Postgres 16 and runs the security/checkout suite.
# Usage: scripts/db-test.sh            (needs Docker)  |  PGURL=postgres://...@127.0.0.1:... scripts/db-test.sh (empty local DB)
# On a low-RAM PC skip this and let GitHub Actions run it (job `db` in .github/workflows/ci.yml).
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -z "${PGURL:-}" ]]; then
  docker rm -f tm-dbtest >/dev/null 2>&1 || true
  docker run -d --name tm-dbtest -e POSTGRES_PASSWORD=pw -p 54999:5432 postgres:16 >/dev/null
  trap 'docker rm -f tm-dbtest >/dev/null 2>&1 || true' EXIT
  for _ in $(seq 1 30); do pg_isready -h 127.0.0.1 -p 54999 -U postgres >/dev/null 2>&1 && break; sleep 1; done
  PGURL="postgres://postgres:pw@127.0.0.1:54999/postgres"
fi
# SAFETY: the suite TRUNCATEs auth.users and creates stub roles. Refuse anything that is not a local throw-away DB.
case "$PGURL" in
  *@127.0.0.1:*|*@localhost:*|postgres:///*|*@/*) ;;
  *) echo "REFUSING to run destructive tests against a non-local database." >&2; exit 3;;
esac
run() { psql "$PGURL" -X -q -v ON_ERROR_STOP=1 -f "$1"; }
run supabase/tests/00_local_supabase_stub.sql
for f in supabase/migrations/0*.sql; do
  case "$f" in *seed*) continue;; esac
  echo "apply $f"; run "$f"
done
run supabase/tests/10_security_and_checkout.sql
