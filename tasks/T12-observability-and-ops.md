# T12 — Observability, backups, runbooks  (HUMAN)

1. Errors: Sentry (or Vercel Observability only if sufficient) for web + API; PII scrubbing; release tagging by commit SHA; source maps uploaded privately.
2. Logs: structured JSON with `requestId`, user id (hash), route, latency; no tokens, no receipts, no full webhook bodies.
3. Uptime: external check on `/api/v2/ready` and the app root with alerting to the owner's phone; public status page later.
4. Backups: paid Supabase plan with daily backups (PITR if budget allows) + weekly `supabase db dump` to private storage; **restore drill** into a scratch project, time it, record in `docs/RUNBOOK.md`.
5. Runbooks (`docs/RUNBOOK.md`): payment stuck pending, webhook failing, DB at capacity, leaked key (rotate order), bad deploy (rollback), user data deletion request, tutor dispute.
6. Alerts: error-rate spike, webhook 4xx/5xx, `payment_events.outcome='amount_mismatch'` count > 0, pending payments older than 24 h.

## Verify
Trigger a test error and see it in Sentry with the right release; stop staging API and see the uptime alert; restore drill log with timings.
