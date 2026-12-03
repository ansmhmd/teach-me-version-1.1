# ADR 007 — Payments: Chargily Pay v2 + manual receipts, one confirmation path

Status: accepted · Date: 2026-11-30

- Automatic: create a Chargily checkout for a `payments` row (metadata carries our payment id), redirect the student,
  receive a signed webhook. Verify HMAC-SHA256 of the raw body with the secret key against the `signature` header
  (constant-time compare) before trusting anything. Use test mode until the owner completes provider onboarding.
- Manual (CCP / BaridiMob): student pays outside the app, uploads a receipt (signed upload), admin reviews.
- Both paths end in `confirm_payment(payment_id, provider, event_id, event_type, amount, payload)`: idempotent on
  `(provider,event_id)`, amount must equal the stored amount, approves payment and confirms booking in one transaction.
- Unpaid pending bookings expire (cron) and release seats. Refund = admin action that cancels the booking, restores the
  seat, marks the payment `refunded`, writes an audit row; money movement stays manual until a provider refund API is wired.
- Never log card data, receipts or full webhook payloads containing personal data; store the minimum in `payment_events`.
