> ✏️ **MODIFIED (revision 2).** Read `tasks/STATUS.md` for what changes: shared leader backend, one Vercel project (web only), no API project.

# T09 — Tests that protect money and trust

1. API: unit + integration for guards, bookings, payments, cart, admin, webhooks (already specified in T03–T05); coverage gate 70 % lines on `modules/{bookings,payments,cart,auth}`.
2. Database: keep `supabase/tests/10_security_and_checkout.sql` green; add one assertion per new RPC and per new RLS policy (deny and allow case).
3. Web-v2: Vitest for hooks/mappers; React Testing Library for forms; MSW for API mocks; snapshot of the AR locale for RTL regressions.
4. Playwright e2e (staging): discovery → tutor → cart → checkout (test mode) → confirmed booking → feedback; admin approves a manual receipt; AR/RTL run; keyboard-only run;
   offline shell; slow-3G run with budget assertions.
5. Load smoke: k6 or autocannon 50 rps for 60 s on `/api/v2/tutors` and the checkout path (staging only) — record p95 and error rate in `docs/PERF.md`.

## Verify
CI shows all suites; paste the coverage table and the e2e report summary.
