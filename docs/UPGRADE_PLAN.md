# Teach Me — Upgrade Plan (reviewer's verdict, decisions and roadmap)

> ## Revision 2 (2026-12-02): aligned with the leader's v1.1 app
> The findings in section 2 are about the **legacy NestJS + 001–017 schema** and remain true for it (all reproduced). The release path changed: the web shares the leader's Supabase backend
> (ADR 008), uses **Teach Blue** (`DESIGN.md`), and follows `tasks/STATUS.md` (T00 → A00 … A09). Sections 3–5 below are historical context; where they disagree with ADR 008, ADR 008 wins.
> Still fully valid and reused: the security method (attack tests that must be denied), key audit, secrets rules, CI gates, Vercel/Supabase setup, observability, legal readiness.


Date: 2026-11-30 · Author: Claude (reviewer) · Implementer: OpenCode + Big Pickle · Owner: Abderrahmane

Evidence labels used below: **[R]** reproduced on a real PostgreSQL 16 (script in `supabase/tests/`),
**[C]** confirmed by reading the code, **[T]** reported by the team's own docs and not re-checked,
**[?]** needs a live check (task says which).

## 1. Verdict

The v2 front end is a good, honest foundation (strict TS, i18n/RTL, tokens, small bundle, trust copy).
The product is **not releasable**: the money path is broken, the database lets any signed-in user become
admin or book for free, and nothing is deployed. All of that is fixable without a rewrite, in a fixed order.
The single most important change of plan: **make the NestJS API the only writer** (service role + explicit
authorization) and make the Supabase Data API read-only for end users. Everything else follows from that.

## 2. Verified findings, ranked by release risk

| # | Sev | Finding | Evidence | Fixed by |
|---|---|---|---|---|
| F1 | CRIT | Any user can set `profiles.role='admin'` (UPDATE and INSERT policies have no column limits) | [R] | 017 + T03 |
| F2 | CRIT | Any user can insert their own `confirmed` booking at price 0 and an `approved` payment; confirmed bookings unlock paid materials | [R] | 017 + T03 |
| F3 | CRIT | Cart owner can UPDATE `cart_items.unit_price`; migration 015 trusted it | [R] | 016 (price recheck) + 017 |
| F4 | CRIT | `checkout_cart` (015) fails on every call: text inserted into enum column `payment_method` | [R] | 016 |
| F5 | HIGH | Tutors can INSERT/UPDATE `is_verified`, `rating`, `review_count` (no column limits) — breaks the whole trust story | [C] policy text, same mechanism as F1 | 017 |
| F6 | HIGH | All 28 admin RLS policies test `auth.jwt()->>'role'='admin'`; that claim is `authenticated`, so admins see 1 of 4 profiles | [R] | 016 |
| F7 | HIGH | `reviews_insert_student` compares a column to itself: after the first review nobody can review | [R] | 016 |
| F8 | HIGH | `logs` has no RLS: anon can read and write it | [R] | 017 |
| F9 | HIGH | Migrations do not replay on an empty database (005 uses `ADD CONSTRAINT IF NOT EXISTS` ×3, drops CHECKs after the enum cast, needs `pg_trgm`); seeds use non-UUID ids and missing `auth.users` | [R] | patched 005 + T01/T02 |
| F10 | HIGH | One shared Supabase client is created at import time and also used for `signUp`/`signInWithPassword`; supabase-js keeps the signed-in session on that object, so later queries can run as the last user to log in | [C] + known library behaviour; confirm with the 2-user test in T00 | T03 |
| F11 | HIGH | `POST /bookings` accepts `total_price` from the client and skips seat checks | [C] | T04 |
| F12 | HIGH | Nothing confirms a booking when a payment is approved; `PUT /payments/:id/verify` takes an unvalidated status, audit actor is hard-coded `'admin'`; no webhook, no refund logic | [C] | 016 `confirm_payment` + T05 |
| F13 | HIGH | Password reset cannot work: `profiles.email` does not exist and the token is never delivered | [C] | T04 (use Supabase Auth reset) |
| F14 | MED | `admin_permissions = NULL` means super-admin in migration 010 but the guard denies it | [C] | 016 data fix + T04 |
| F15 | HIGH | `/api/v2/*` does not exist; v2 `VITE_DEMO_MODE` defaults to `true` and would silently ship sample tutors | [C] | T06, T08 |
| F16 | MED | CI/deploy workflow builds v1 only, hides test failures (`|| true`), no migration or v2 gates | [T] | T10 |
| F17 | MED | Receipt HTML unescaped + inline `onclick` blocked by CSP; certificates stored as a public HTML object | [T] | T04, T13 |
| F18 | MED | Service worker caches every navigation response (even 404/500) as `/index.html` | [C] | T08 |
| F19 | MED | No API tests, no e2e, `lint` is `tsc`; keyboard flow and 375 px never verified | [T] | T09 |
| F20 | MED | Public tutor pages are client-rendered: invisible to Google, which a marketplace cannot afford | [C] | T08/T14 |
| F21 | MED | Skip-link text wrong, hard-coded English labels, Google Fonts from a third party | [T] | T08 |
| F22 | OPS | No hosting, no environments, no runbook, no monitoring, no backups policy | [C] | T02, T11, T12 |

Reproduction: `bash scripts/db-test.sh` replays 001–017 on a throw-away Postgres 16 and runs 29 assertions
(attacks must be denied, legitimate paths must work, checkout replay/rollback/price-tamper, payment idempotency).
A 6-way parallel race for the last seat was also run by hand: exactly 1 booking, 5 rejections, seats = 0.

## 3. Decisions (each has an ADR in `docs/adr/`)

1. **ADR 005 — API is the only writer.** All DB access in `apps/api` uses `getSupabaseAdmin()` *after* the guard has
   authorized the caller. Sign-in/up calls use a throw-away anon client (`persistSession:false`). Browser clients
   keep read-only Data API access (Realtime needs it). RLS stays on as defence in depth. Migration 017 enforces it.
2. **Contract.** Add `/api/v2` additively using Nest URI versioning with `defaultVersion: '1'`, so every v1 path is
   unchanged. v2 gets typed, cursor-paginated read endpoints + `/api/v2/health`. Writes reuse hardened v1 routes.
3. **Roles.** `profiles.role` stays the source of truth; RLS uses `private.is_admin()` (live lookup, no dashboard hook
   needed). `admin_permissions` is explicit (`{"tier":"super","permissions":["*"]}`), never NULL.
4. **Auth in v2.** Browser uses supabase-js for session handling, Google sign-in, and password reset via
   `resetPasswordForEmail` + custom SMTP; API validates the Bearer token. The custom `password_resets` flow is retired in v2.
5. **Payments.** Chargily Pay v2 (EDAHABIA/CIB) for automatic payment; CCP/BaridiMob stay as manual receipt review.
   Every approval goes through `confirm_payment` (idempotent, amount-checked, booking confirmed atomically).
   Webhooks: HMAC-SHA256 of the **raw** body vs the `signature` header with the Chargily secret key (needs `rawBody:true`).
6. **Hosting.** Two Vercel projects (`web-v2` static, `api` NestJS zero-config, region `cdg1`) + two Supabase projects
   (staging, production) in the nearest EU region. Preview deployments → staging Supabase; Production → production
   Supabase. Uploads bypass the function: the API issues signed Storage upload URLs (Vercel request bodies are small).
7. **Demo mode** defaults to `false`; the production build must fail if it is `true`.
8. **Money** stays `NUMERIC` DZD for now (documented); integer minor units are a later migration, not a blocker.

## 4. Target architecture

```mermaid
flowchart LR
  U[Browser / PWA\napps/web-v2 on Vercel] -- Bearer JWT --> A[NestJS API\nVercel Function cdg1]
  U -- Auth + Realtime read --> S[(Supabase\nPostgres + Auth + Storage)]
  A -- service role, authorized in code --> S
  A -- create checkout --> C[Chargily Pay v2]
  C -- signed webhook --> A
  A -- confirm_payment RPC --> S
  U -- signed upload URL --> S
  GH[GitHub Actions] -- db replay + tests + builds --> V[Vercel previews / prod]
```

## 5. Roadmap (do in this order; each task is one file in `tasks/`)

| Phase | Task | Goal | Needs human |
|---|---|---|---|
| 0 Safety | T00 | Rotate/verify keys, branch backup, 2-user session test | yes |
| 0 | T01 | Land repaired migrations + DB test suite in the repo and CI | no |
| 1 Backbone | T02 | Supabase staging+prod projects, config.toml, auth/SMTP/storage, repaired seeds, advisors | yes |
| 1 | T03 | API data-access refactor, then apply 017 | no (apply 017: yes) |
| 1 | T04 | API correctness: booking price, payment verify, receipt escaping, reset, admin DTOs | no |
| 2 Money | T05 | Payments: confirm_payment, Chargily, manual receipts via signed upload, refunds | yes (keys) |
| 2 | T06 | `/api/v2` reads, health/readiness, typed errors | no |
| 3 Product | T07 | v2 core loop: auth, cart, checkout, bookings, session, feedback, receipts, admin | no |
| 3 | T08 | Front-end hardening: demo fail-closed, i18n/a11y/RTL, fonts, SW, SEO prerender | no |
| 4 Ship | T09 | Tests: API integration, Playwright e2e, a11y, RTL screenshots | no |
| 4 | T10 | CI/CD gates, Dependabot, branch protection | yes (GitHub) |
| 4 | T11 | Vercel deployment: staging then production, domains, env, rollback drill | yes |
| 4 | T12 | Observability, backups/restore drill, runbooks, uptime | yes |
| 4 | T13 | Security, privacy and legal readiness | yes (lawyer) |
| Post | T14 | Growth backlog (verification workflow, notifications, payouts, SEO) | — |
| Gate | RELEASE | Cutover checklist; v1 stays until the owner signs | yes |

Honest size: roughly 6–10 weeks part-time for one student with an agent doing the typing. The order matters more
than the speed: nothing in Phase 3 is worth building on top of the Phase 1–2 defects.

## 6. Things that are easy to forget (all are covered by a task)

- **Cost/terms:** Supabase free projects pause when idle and have no backups; a production marketplace needs a paid
  plan. Vercel Hobby is for non-commercial use; a business that takes payments needs a paid plan. Re-check both
  providers' current terms before launch.
- **Algeria:** payment provider onboarding (business documents), personal-data law 18-07 and data transferred abroad,
  consumer/refund terms, tutors as independent contractors, invoices/receipts. Ask a local lawyer; the plan only
  prepares the product so the answers can be implemented.
- **Minors:** many students are under 18. Needs parental consent rules, tutor safeguarding rules, message reporting.
- **Trust operations:** tutor document verification workflow with private storage, review moderation, dispute and
  refund handling with a written SLA, abuse reporting, audit log for every admin action.
- **Sessions:** public Jitsi rooms are guessable-by-link; use authorized rooms (JWT / 8x8 JaaS) or self-host.
- **Messaging:** transactional email (booking, receipt, reset) through authenticated SMTP; WhatsApp/SMS later.
- **Low bandwidth devices:** keep the 200 kB budget, image sizes, data-saver mode, skeletons, offline shell.
- **SEO:** prerender public tutor/course/legal pages with per-language `hreflang`, sitemap, structured data.
- **Backups:** daily export + restore drill, not just "Supabase has backups".
- **Supply chain:** lockfiles committed, pinned versions, `npm audit` gate, secret scanning, Dependabot.
- **Support:** help desk page, contact channel, status page, in-app "report a problem".

## 7. Definition of done for the first public release

All of: 29 DB assertions green in CI; API and v2 tests green; e2e discovery → checkout → webhook → confirmed booking
→ feedback green on staging; Lighthouse ≥ 95 on 375 px throttled mobile for `/`, `/tutors`, `/tutors/:id`;
keyboard-only booking works; AR/RTL screenshots reviewed; `VITE_DEMO_MODE=false` asserted in production;
secrets rotated; restore drill done; legal pages reviewed by a human; owner signs `tasks/RELEASE.md`.

## 8. What I could not verify (be honest about it)

- Real values of `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_KEY` (`scripts/check-supabase-keys.mjs` answers this locally).
- Whether production behaves as F10 predicts (T00 two-user test).
- The v1 web source (`apps/web/src`) is not in the bundle: grep it for direct `supabase.from(...).insert/update`
  calls **before** applying 017, and move any you find behind the API first.
- The live database schema may differ from the migration files (005 could not have run as written). T02 dumps it and diffs.
- Vercel `regions`, rewrite regex and Chargily event names must be checked against the live docs by the agent in T05/T11.
