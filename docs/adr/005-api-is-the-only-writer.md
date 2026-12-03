# ADR 005 — The NestJS API is the only writer

Status: accepted · Date: 2026-11-30

## Context
Reproduced on PostgreSQL 16: with the public anon key plus any user session, PostgREST can set `profiles.role='admin'`,
insert confirmed bookings and approved payments, and edit `cart_items.unit_price`. The API also shares one Supabase
client object across all requests and uses it for sign-in, so sessions can bleed between users.

## Decision
- `apps/api` reads and writes with `getSupabaseAdmin()` (service role) **after** the guard authorizes the caller and the
  service checks ownership. No query trusts a client-supplied id, price, status or role.
- Sign-up / sign-in / token verification use a new anon client per call with `persistSession:false, autoRefreshToken:false`.
- Browsers may read through the Data API (RLS, own rows) and use Realtime; they cannot write money, role, price, rating,
  verification or booking status. Migration 017 enforces this with REVOKE + column grants.
- `checkout_cart` and `confirm_payment` are SECURITY DEFINER and executable by `service_role` only.
- Service-role key lives only in server env vars (Vercel "Sensitive", never `VITE_*`).

## Consequences
Positive: one place to audit; direct-REST attacks closed. Negative: every write needs an API route, and the API is on the
critical path (so it needs tests, health checks and rate limits). Rollback: re-grant on the specific table (never `GRANT ALL`).
