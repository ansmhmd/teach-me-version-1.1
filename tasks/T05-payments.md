> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T05 — Payments end to end  (HUMAN for keys; test mode first)

Read ADR 007 and the live Chargily Pay v2 docs (dev.chargily.com/pay-v2) before coding; confirm event names, payload fields and the signature header.

1. `PaymentsModule`: `POST /api/v1/payments/:bookingId/checkout` → creates a Chargily checkout (amount from our `payments` row,
   currency `dzd`, `metadata.payment_id`, success/failure URLs on `app.<domain>`), returns the checkout URL.
2. `POST /api/v1/webhooks/chargily` (public route, no auth guard, excluded from throttle bursts): needs `rawBody:true` in `main.ts`;
   verify HMAC-SHA256 of the raw body with `CHARGILY_SECRET_KEY` vs the `signature` header using `timingSafeEqual`; on valid
   paid event call `confirm_payment`; always answer 200 to duplicates; non-2xx only for bad signature (401) or transient DB error (500).
3. Manual path: `POST /api/v1/payments/:id/receipt-upload-url` returns a signed Storage upload URL for `receipts/<uid>/<paymentId>/<uuid>.<ext>`
   (allowed: jpg/png/pdf, ≤ 5 MB checked client-side and by bucket policy); then `POST /payments/:id/receipt` records the object path.
   Admin lists pending receipts and opens them through short-lived signed URLs.
4. Cron `GET /api/cron/expire-bookings` (Bearer `CRON_SECRET`): cancel `pending` bookings older than 24 h with no approved payment and restore seats
   (RPC `expire_pending_bookings`, service_role only). Register in `apps/api/vercel.json` `crons` (production only).
5. Refund: admin endpoint `POST /payments/:id/refund` (permission `payments.refund`) → RPC `refund_payment` (payment `refunded`, booking `cancelled`, seat restored, audit row).
6. Tests: signature valid/invalid, duplicate event, amount mismatch, event for unknown payment, expiry, refund; a Postgres-level test for each new RPC added to `supabase/tests/`.

Human: create Chargily test keys, set `CHARGILY_API_KEY`/`CHARGILY_SECRET_KEY` only in Vercel *Preview* env; register the staging webhook URL.

## Verify
CI green; on staging with test keys a real test payment turns booking `confirmed` and a replayed webhook changes nothing (show both DB rows and the 200 responses).
