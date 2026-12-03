# A05 — Payments: make credit purchases real (fixes the leader's blocker 4)  (HUMAN for keys)

Principles from ADR 007 apply with credits instead of bookings. Read the current Chargily Pay v2 docs first (event names, payload, `signature` header). Test mode only until the owner signs.
1. Table `payment_orders` (id, user_id, package_code, amount_dzd, status `pending|paid|failed|expired|refunded`, provider, provider_checkout_id, created_at) and `payment_events` (provider, event_id UNIQUE, type, order_id, outcome, payload minimal) — RLS on, no client write, own-row read only for orders.
2. Edge Function `create-chargily-checkout` (exists in his repo): keep JWT auth, CORS allow-list from env, package price from the DB, **create the `payment_orders` row first**, send `metadata.order_id`, **fail with an error when keys are missing** (no sandbox fallback), success/failure URLs from `APP_URL` env (not hard-coded Netlify/Vercel).
3. Edge Function `chargily-webhook` (no JWT; verify HMAC-SHA256 of the raw body against the `signature` header with `timingSafeEqual`; reject with 401 on mismatch): on paid event call RPC `fulfil_order(order_id, provider, event_id, amount)` (service_role only, SECURITY DEFINER): idempotent on `(provider,event_id)`, amount must equal the order amount, grants credits through `purchase_package` logic in one transaction, marks the order paid. Duplicates return 200 with no effect.
4. Web: Packages screen calls `create-chargily-checkout` (through `supabase.functions.invoke`) and redirects; return page polls the order status (max 60s) then shows balance. Delete the mock in `chargily.ts` equivalents; gate paid plans by `VITE_PAID_PLANS_ENABLED`.
5. Expiry job (pg_cron or scheduled Edge Function): `pending` orders older than 24 h → `expired`.
6. Tests: SQL assertions for `fulfil_order` (wrong amount, duplicate event, unknown order, parallel duplicates), Edge Function tests (bad signature, good signature), e2e with Chargily test mode on staging showing credits granted exactly once after a replayed webhook.

## Verify
Paste DB assertion output, webhook replay result (200 + one ledger row), and the staging e2e. Live keys are the owner's step in `tasks/RELEASE.md`.
