> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T07 — v2 core loop (discovery → trust → pay → session → feedback)

Use `docs/SPEC.md` (the source of truth) and `DESIGN.md`. Build, in this order, each behind the real API (no demo data):
1. Auth: sign-in/up with supabase-js, Google, forgot/reset password, session refresh, protected routes, role-aware nav.
2. Tutor search/detail wired to `/api/v2` (loading, empty, error, offline states).
3. Cart + checkout (idempotency key per attempt, "Price changed" → refresh cart, sold-out message, payment method choice, Chargily redirect, manual receipt upload with progress).
4. My bookings (status timeline, pay now, cancel, receipt, join session when confirmed and within the window).
5. Session: authorized Jitsi room per booking (room name = HMAC of booking id; JWT/JaaS if configured), mic/camera permission help.
6. Feedback + review (only completed bookings), question to tutor, notifications (Realtime read + mark read via API).
7. Tutor area: profile, schedule, bookings, earnings view (read-only), document upload for verification.
8. Admin: payments queue (receipt viewer, approve/reject with reason), tutor verification queue, review moderation, audit log viewer.
Every screen: AR/FR/EN, RTL, 375 px, keyboard path, skeleton + error + empty state, no hard-coded strings.

## Verify
Playwright happy path on staging for steps 1–4 and 8 with Chargily test mode; screenshots in Arabic (RTL) and French at 375 px attached to the report.
