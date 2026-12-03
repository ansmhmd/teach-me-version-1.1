# Known gaps and risks

Last updated: 2026-12-03. Read this before calling any work "done".

## Upgrade pack v2 (added 2026-12-03)

- The reviewer's pack is integrated as a gated track: `docs/upgrade-pack/README.md`, `tasks/`,
  `scripts/`, `shared-backend/`, `supabase/tests/`, `design-reference/`, `docs/LEADER_ALIGNMENT.md`,
  `docs/UPGRADE_PLAN.md`, `docs/adr/005`–`008`, migrations `016`/`017`, adapted CI.
- **A00 partially answered (2026-12-03):** rows 11 (Teach Blue), 12 (ADR 008 in principle) and 13
  (keep 005, CI DB job off) are settled. Rows **1, 2, 5, 6, 7, 9, 10** are still open and gate A02+:
  staging clone, leader schema contract, domain/Vercel project, payments. ADR 008 is accepted in
  principle but **not operational**: there is no staging project, no `docs/CONTRACT.md` and no
  generated types yet.
- **Not applied:** no SQL was run, no migration was edited, no hosted database was touched, no
  `.env` was read, no commit/push/deploy was made.
- The pack's CI DB job is disabled: it depends on a patched `005` we deliberately did not adopt.
  A disposable replay of the unmodified chain is still required before it can be enabled.
- The pack's further findings (F1–F22, L1–L11) are indexed in `docs/UPGRADE_PLAN.md` and
  `docs/LEADER_ALIGNMENT.md`. They overlap the critical API/data gaps listed below; none is closed
  by merely adding the pack.
- Conflicting pack originals (indigo `DESIGN.md`/tokens, root `AGENTS.md`, patched `005`,
  `opencode.json`, Vercel configs) are preserved in `docs/upgrade-pack/conflicting-originals/`.

## A01 design foundation (applied 2026-12-03)

Closed by A01: Teach Blue tokens and `DESIGN.md` (ADR 010), self-hosted Alexandria, Phosphor icons
(Lucide removed), brand kit in `public/brand/`, real 192/512 + maskable + apple-touch icons,
`favicon.ico`, `1200×630` OG image, manifest metadata, AR-first default language, pill buttons/inputs.

Still open:

- **Auth screens (§8 of `DESIGN.md`) are not built yet.** The Welcome/Login/Register layout, the glass
  sheet, the animated password eye and the 430px desktop card do not exist anywhere in `apps/web-v2`
  yet. A02 must build them against `design-reference/login/*.png`.
- **No Lighthouse re-measurement after the font/icon swap.** Entry bundle is **169.0 kB gzip** (budget
  200 kB, up from 159.6 kB, the difference is Phosphor). LCP/CLS with Alexandria (`font-display: swap`,
  preloaded? no) and the new PNG icons have not been measured on a throttled connection.
- **The pixels were never looked at by a human or a vision model.** Captures exist in
  `docs/screenshots/` for home in AR/FR/EN at 375/768/1280/1536, the tutor list at 375 and 1280, the
  style guide at 1280 and dark mode at two sizes — but every check was computed from the DOM/CSSOM
  (contrast, overflow, heights, font loading), not from reading the images. Tutor profile, 404, 500
  and the French/English inner pages have no capture at all.
- **Dark mode values are a proposal** (the app's dark mode is an override hack). They were not reviewed
  by a designer; contrast was checked by hand only.
- **Phosphor is tree-shaken per icon** (imports are named), but the `@phosphor-icons/react` barrel is
  large; confirm the final chunk sizes in `npm run build` stay under the 200 kB gzip budget.
- **The legacy API fails `npm audit --omit=dev --audit-level=high`** (9 advisories: 1 critical in
  `proxy-addr`, 5 high incl. `source-map-js`, plus `qs` and `sanitize-html`). It is frozen legacy
  code on the way out, so the CI step is `continue-on-error: true` and the failure stays visible
  without blocking `upgrade/**`. Do not "fix" it by bumping the frozen lockfile without testing v1.

## Sharing state (2026-12-03)

- The work is published as a **single root commit** on `upgrade/teach-blue-a01` in the fork
  `ansmhmd/teach-me-version-1.1`. 355 files, 5.2 MB, no `.env`, no inherited history.
- It could not be pushed to `mahdimerabti/teach-me-version-1.1`: the account has `pull` only.
- Because the branch is unrelated to the leader's history, merging it later needs
  `git merge --allow-unrelated-histories`, or a manual copy of `apps/web-v2` — there is nothing to
  conflict with today, by design.
- The local `origin` remote (`adelmerabti/techme`) returns 404 and is dead.

## Release blockers

1. **Migration 015 is unverified against a real database.**
   - `supabase/migrations/015_checkout_atomicity_refunds.sql` adds the atomic checkout RPC,
     idempotency table, refund columns and `refunded` enum value.
   - It has not been applied to a live Supabase/Postgres instance.
   - There is no integration test for atomicity, idempotency or seat exhaustion.
   - The API checkout method now calls this RPC via the service role; it will fail until the
     migration is applied.

2. **The v2 core loop is not built yet.**
   - `/cart`, `/checkout`, `/bookings/:id`, post-session feedback and admin moderation are
     still page shells or out of scope in the current routes.
   - `SPEC.md` P1 items 8–10 remain open.

3. **The documented `/api/v2/*` surface does not exist.**
   - `SPEC.md` and `apps/web-v2/src/features/tutors/api.ts` call `/api/v2/health`, `/api/v2/tutors`,
     etc., but the API only sets a global `/api/v1` prefix (`src/main.ts:27`) and implements no v2
     routes.
   - In non-demo mode, v2 tutor fetching will return 404. Decide whether to implement the v2
     contract or repoint the client to real v1 endpoints before any deployment.

4. **Production demo mode is unsafe by default.**
   - `apps/web-v2/src/config/env.ts` defaults `VITE_DEMO_MODE` to `true`, and `.env` sets it true.
   - A production build without an explicit override silently serves sample tutors/reviews.
   - Default it to false in prod, fail the build on demo deploys, and assert the banner in e2e.

5. **No cutover approval.**
   - v1 must remain runnable. Do not delete `apps/web` or switch production traffic.

## Verification gaps

- Multi-viewport screenshots at 375 / 768 / 1280 / 1536 were not visually reviewed. The browser
  tool exposed only a fixed ~1000 px viewport, and the vision bridge was rate-limited.
- Lighthouse passes on implemented routes, but LCP under a throttled mobile profile has not been
  measured.
- Keyboard-only discovery → checkout has not been tested because checkout UI does not exist yet.
- `npm run lint` in v2 currently aliases `tsc --noEmit`; there is no ESLint configuration.
- API and web v1 have no automated test runner.
- `.github/workflows/deploy.yml` builds and deploys v1 only. It does not run v2 typecheck/test/build,
  API tests, migration validation or a bundle budget, and `npm test || true` hides failures.
- `PAGINATION_MAP.md` claims "18/18 PASSED" without test evidence. Treat such claims as stale.
- README mentions Zoom while the code/Jitsi path is the live-session integration. Verify before
  publishing copy.
- `CLAUDE.md`, `docs/BUILD_AND_VERIFY.md` and `README.md` contain historical Lighthouse and
  multi-viewport claims captured in an earlier environment. Re-measure before citing them as
  current evidence.

## API / data gaps

### Verified critical gaps

- **Anon Supabase client has no per-request JWT.** `apps/api/src/config/supabase.ts:34` creates one
  anon-key client; RLS in migrations 002/006 needs `auth.uid()` or a real JWT. Authenticated flows
  can be denied. Use the service-role client where the API already authorizes, or forward the caller
  JWT. Decide with an ADR before changing code.
- **`profiles.email` does not exist.** Forgot-password and change-password query it, but no
  migration adds it. Reset tokens are stored but never delivered, so reset is not usable end to end.
- **Super-admin semantics conflict with the permission guard.** Migration 010 documents
  `admin_permissions = NULL` as super admin; `admin-permission.guard.ts:24-30` denies null/empty.
  All 27 permission-scoped admin routes currently 403 for that case.
- **Direct booking price is client-controlled.** `bookings.controller.ts:9-15` accepts
  `total_price`; `bookings.service.ts` inserts it verbatim. Payment validation compares only to that
  value, so a student can self-price. Direct booking also bypasses checkout seat checks.
- **`logs` has no RLS.** `001_schema.sql:124-130` creates it; 002/006 omit it. The logger writes
  emails, user IDs and metadata with the public anon key.
- **Receipt HTML has unescaped values** (`payments.service.ts:89-94`) and an inline `onclick` that
  Helmet's CSP blocks.
- **Refund logic is incomplete.** Partial refunds mark the whole payment `refunded`, do not
  accumulate, and have no gateway/webhook integration.
- **Payment verification is weakly authorized.** `payments.controller.ts:49-54` accepts an
  unvalidated `@Body('status')`, uses only `RolesGuard(admin)` and hardcodes the audit actor to
  `'admin'`; arbitrary status values can be written.

### Other gaps

- Several admin endpoints still accept raw `any` bodies. Add DTOs before relying on them.
- Certificate storage uses a plain public HTML object in the `certificates` bucket. A durable,
  private-by-default certificate strategy is still needed.
- The `tutor_verification`, `payment_events` and `refund_claims` tables described in `SPEC.md`
  are not implemented in the migrations. Current verification lives on tutor/profile fields.
- Refund columns were added in migration 015 but refund flows need integration tests.
- Impersonation now fails closed. A real signed, short-lived, audited impersonation flow is not
  implemented.
- PostgREST search input is sanitized, but a broader review of dynamic filter construction is
  still needed.
- Money is still stored as numeric amounts, not integer minor units. Currency is implicit (DZD).
- IDs are UUID v4, not UUIDv7/ULID; ordering relies on timestamps.
- No API test suite exists. `scripts/test-pagination-boundaries.ts` duplicates DTO definitions
  instead of importing the real contract.

## Docs and ops gaps

- Some historical maps are stale relative to code (deployment maps list migrations 001–007 while
  001–015 exist; security/rate-limit/role claims conflict with the current API).
- No concrete deployment target/runbook is documented for static web + API + Supabase.
- No health/readiness endpoint evidence exists in the handoff docs.
- Secrets exist in `apps/api/.env`, `apps/web/.env`, `apps/web-v2/.env` and `supabase/.temp/*`.
  If the folder or git history was ever shared, rotate the Supabase keys, especially the
  service-role key. Use `tools/export-claude-handoff.ps1` for external sharing.
- A `.git` repository now exists on `main` tracking `origin/main`, but most v2 and reliability
  work is still uncommitted. Do not commit or push unless asked. Existing uncommitted v1 cart
  work must be preserved.

## UX gaps

- Loading/empty/error states exist for tutor list and shared primitives, but not yet across the
  full booking/payment/feedback journey.
- Arabic content is translated, but some tutor/course data remains Latin-script names and
  French/English descriptions. Mixed-direction rendering needs review with real data.
- The "verified" story currently uses demo evidence criteria; no real document review workflow
  is wired into v2.
- Guarantee/refund copy exists as content pages, but no refund request flow is connected.
- The v2 skip link says "Browse tutors" instead of "Skip to main content"; language/theme labels
  are hardcoded English and several style-guide strings are not translated.
- Google Fonts are imported from a third party; self-hosting or a system-stack fallback is still
  needed for the offline/privacy goals.
- v1 cart lacks optimistic rollback and checkout idempotency, keeps stale errors after successful
  updates, has unlabeled quantity/remove buttons, and counts items rather than quantities.

## Recommended next slices

1. Decide the API contract: implement `/api/v2/*` or repoint v2 to real `/api/v1` endpoints. Record
   the decision in an ADR.
2. Decide the Supabase client strategy (per-request JWT vs service role with explicit checks) and
   resolve `admin_permissions = NULL` semantics. Record both in ADRs.
3. Apply migration 015 to a disposable database and test replay, concurrency, seat exhaustion,
   empty cart and rollback.
4. Make production demo mode fail closed.
5. Fix password reset (`profiles.email` and delivery), client-controlled booking price, unprotected
   `logs`, receipt escaping and payment-verification authorization.
6. Build `/cart` → `/checkout` → receipt with explicit fee breakdown and idempotency key.
7. Build booking timeline, cancellation policy and post-session feedback.
8. Add API DTOs and tests for the remaining raw-body admin endpoints and CI gates (v2 typecheck,
   test, build, bundle budget, migration validation, a11y).
9. Complete deployment docs and multi-viewport visual verification.
10. Ask for explicit cutover approval.
