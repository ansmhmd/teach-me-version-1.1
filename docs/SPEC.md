# SPEC — Teach Me v2 (market-ready remaster)

Version: 0.1 · Date: 2026-11-27 · Status: P0 verified; P1 in progress

Implementation status (2026-11-27):
- v2 foundation, i18n/RTL, UI primitives, style guide, tutor discovery and profile are built and verified.
- `npm run build`, `npm run typecheck` and `npm test` pass in `apps/web-v2`; API and v1 builds pass.
- Lighthouse on the tutor profile reports 100/100/100 (accessibility, best practices, SEO); no console errors.
- Initial JS is 187.79 kB / 56.47 kB gzip plus shared React 302.26 kB / 95.45 kB gzip; the >500 kB warning is gone.
- API hardening applied additively: no reset-token leak, global throttler guard, fail-closed admin permissions, server-side payment amount validation, DTO validation, sanitized admin search, HTML-escaped certificates, real student name on certificates, and an atomic/idempotent checkout RPC in migration 015.
- Not yet complete: multi-viewport screenshot review (browser tooling exposes a fixed ~1000 px viewport), P1 cart/checkout/bookings/feedback UI, API integration tests, deployment docs, explicit cutover approval.

## 1. Goal

Turn the existing Teach Me tutoring marketplace into a product a student can trust with money and
study time: find a verified tutor, see real evidence, book and pay transparently, attend a session,
give feedback, and get help when something goes wrong. Deliver it as `apps/web-v2` beside the working
v1 app, with additive API changes so v1 never regresses (ADR 001).

## 2. Users

| User | Job to be done | What they need to trust us |
|---|---|---|
| Student (secondary / L3 / Master) | Find the right tutor for a specific subject and book one lesson | Verified tutor identity, real reviews with lesson counts, clear price in DA, refund/guarantee terms, payment receipt |
| Tutor | Present qualifications, set rates, receive bookings and get paid | Clear verification status, transparent payout and fees, simple session workflow |
| Admin | Verify tutors, moderate reviews, resolve payment disputes | Audit trail, role-gated actions, numbers with a date/source |
| Guest | Evaluate the platform before signing up | Public tutor profiles, honest demo labelling, readable policies |

## 3. Scope — first market-ready release

**In scope**
- Bilingual AR/FR/EN UI with first-class RTL and persisted language switch.
- Trust surfaces: tutor tiers (professional / community), verification badge with criteria, reviews with subject + lesson count + outcome, post-session feedback, explicit cancellation/refund and guarantee copy, legal pages.
- Core loop: tutor discovery → profile → cart → checkout (CCP / BaridiMob / Chargily) → booking → session room → feedback → receipt/certificate.
- Reliability: typed API client, TanStack Query with retries/timeouts, skeletons/empty/error/success states everywhere, optimistic cart with rollback, toast feedback, idempotent payment confirmation.
- Quality: strict TypeScript, Zod validation, unit tests on domain logic, e2e on the critical booking flow, a11y (keyboard, focus, labels, reduced motion), LCP < 2.5s and initial JS < 200 KB gzip.
- Ops: health/readiness endpoint, structured logs, validated env config, CI (install → lint → typecheck → test → build), deploy docs.

**Non-goals (first release)**
- Group classes, instant lessons, live community, subscriptions, B2B/institution segments (see research).
- Replacing Supabase Auth or inventing our own crypto/session handling.
- Removing v1 before v2 passes verification and the user approves cutover.
- Unverified marketing numbers on public pages.

## 4. Screens and routes (v2)

| Route | Purpose | Key states |
|---|---|---|
| `/` | Landing: what it is, how it works, trust cues, real demo label | loading none, CTA to tutors |
| `/tutors` | Search/filter tutors (subject, level, tier, rating, price) | skeleton, empty, error, results, filters in URL |
| `/tutors/:id` | Profile: verification, reviews, pricing, availability, book CTA | not found, loading, error |
| `/courses` | Course catalogue | skeleton, empty, error |
| `/cart` | Cart with quantity/removal and total in DA | empty, updated, error with rollback |
| `/checkout` | Payment method, fee breakdown, confirmation summary | validation error, pending, success, failure |
| `/bookings` | Upcoming/completed lessons with status timeline | empty, error, list |
| `/bookings/:id` | Booking detail, join session, cancel with policy | all statuses |
| `/session/:id` | Live room + Q&A | reconnecting, disconnected |
| `/feedback/:bookingId` | Post-session survey (rating, outcome, comment) | submitted, duplicate guard |
| `/payments` | History + receipts | empty, error |
| `/payments/:id/receipt` | Printable receipt | not found |
| `/certificates` | Earned certificates | empty |
| `/profile`, `/settings` | Profile, language, theme, notifications, password | saved/error |
| `/referrals` | Invite & earn, with rules | copied, error |
| `/admin/*` | Users, tutors/verification, courses, bookings, payments, reviews, audit | role-gated 403 |
| `/help`, `/legal/terms`, `/legal/privacy` | Support and policies | static |
| `*` / `/error` | 404 / 500 | recovery CTA |

## 5. API surface (target design; not implemented)

Existing v1 routes remain under `/api/v1`. The routes below are the intended v2 surface; **none of
them are implemented yet**, and the API currently has no `/api/v2` prefix. In non-demo mode,
`apps/web-v2` tutor calls will 404 until this contract is built or the client is pointed at real
v1 endpoints. Treat this table as a plan, not current behavior:

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/v2/health` | liveness + readiness (no auth) |
| GET | `/api/v2/tutors` | cursor-paginated search with validated filters |
| GET | `/api/v2/tutors/:id` | profile with tier, verification, review summary |
| GET | `/api/v2/tutors/:id/reviews` | cursor-paginated reviews |
| POST | `/api/v2/bookings/:id/feedback` | idempotent post-session survey |
| POST | `/api/v2/payments/:id/confirm` | idempotent confirmation with `Idempotency-Key` |
| GET | `/api/v2/me/trust` | current user's verification state and what is missing |

All write routes enforce server-side authorization (student owns booking; admin for verification),
validate input with Zod/class-validator, and return typed errors with a stable code.

## 6. Data model additions (target design; not implemented)

The tables below are planned. Current migrations 001–015 do **not** contain them; verification
currently lives on tutor/profile fields and post-session feedback is not yet persisted.

- `tutor_verification`: tutor_id, tier (`professional` | `community`), status (`unverified` | `pending` | `verified` | `rejected`), criteria evidence, reviewer_id, reviewed_at.
- `session_feedback`: booking_id (unique), student_id, tutor_id, rating 1–5, outcome tags, comment, created_at. Drives review display and quality analytics.
- `payment_events`: payment_id, provider, event_type, idempotency_key (unique), payload hash, status, created_at. Enables safe retries.
- `refund_claims` (if required by guarantee): booking_id, reason, status, decided_by, decided_at.

Money stays in integer minor units with explicit currency (`DZD`); timestamps UTC; IDs UUID/ULID;
RLS enabled on every new table; indexes on real query paths (tutor_id, booking_id, created_at).

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Payments are mocked / provider credentials unavailable | Keep provider boundary typed; never mark paid without a verified provider event; show demo badge in demo mode |
| No automated tests today (to be confirmed by code audit) | Add unit tests for pricing/cart/feedback rules, integration test for DB policies where possible, Playwright on discovery → checkout |
| RLS or role checks missing on new tables | Deny-by-default policies, server-side ownership checks on every write, security regression tests |
| RTL regressions in mixed AR/FR text | `dir`/`lang` on root, logical properties only, screenshot every key screen in both directions |
| Bundle growth past budget | Route-level lazy imports, direct (non-barrel) Phosphor imports, CI bundle check |
| No deployment target configured | Document a concrete static + API + Supabase deploy path before calling the release market-ready |
| Demo data mistaken for real | Persistent "Demo mode — sample data" banner and mocked provider labels |

## 8. Task list (phased, each phase verified before the next)

**P0 — Foundation**
1. `apps/web-v2` scaffold: Vite 8, React 19, strict TS, Tailwind 4 tokens from `DESIGN.md`, router, providers.
2. Typed API client + Query provider + env validation + error boundary + 404/500 pages.
3. i18n dictionaries AR/FR/EN with RTL root switching and language persistence.
4. UI primitives with all states (Button, Input, Card, Skeleton, Empty, Error, Toast, Timeline, Badge).
5. Style-guide page; visual verification at 375/768/1280/1536 in LTR and RTL.

**P1 — Trust + core loop**
6. Tutor discovery with URL-state filters and cursor pagination.
7. Tutor profile with tier/verification criteria, review summary and specific reviews.
8. Cart → checkout with visible fee breakdown, idempotency key, receipt.
9. Booking detail with status timeline, cancellation policy and session join.
10. Post-session feedback + duplicate guard + admin review moderation.
11. Legal/help pages and guarantee/refund copy.

**P2 — Reliability + ops**
12. Health/readiness, structured logs, validated config, additive API routes with Zod.
13. Unit + integration + one e2e flow in CI; lint/typecheck/build gates.
14. Performance pass (code splitting, images, fonts), a11y pass, deployment docs.

**P3 — Cutover (requires explicit approval)**
15. Compare v1/v2 flows, migrate data if needed, decommission v1 only after sign-off.

## 9. Acceptance criteria

- `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` pass in both v2 and the API.
- Screenshots reviewed at 375/768/1280/1536, AR RTL and FR LTR, for: home, tutors, profile, cart, checkout, bookings, feedback.
- Keyboard-only completion of discovery → checkout; no console errors; reduced-motion respected.
- Initial JS < 200 KB gzip; LCP < 2.5s on a throttled mobile profile.
- No unverified numbers, no lorem ipsum, no placeholder people, no missing loading/empty/error states.
