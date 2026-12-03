# GitHub repository analysis — `mahdimerabti/teach-me-version-1.1`

Analyzed: 2026-11-30.

## Source

- URL: `https://github.com/mahdimerabti/teach-me-version-1.1.git`
- Cloned to: `C:\Users\Star\AppData\Local\Temp\opencode\teach-me-version-1.1-analysis`
- Real v1.1 worktree: `C:\Users\Star\AppData\Local\Temp\opencode\teach-me-v1.1-full`
- v1.1 tip analyzed: `8650a654a665de43dbbdf6093e5aada9cba76083`
- v1.1 date: 2026-11-29
- v1.1 tip commit: `feat(auth): restore compact 36px back button for browser alongside swipe-back`

## Critical finding: this is not the local project's remote

The GitHub repository is a **different project lineage**, not the remote behind the local monorepo.

| | GitHub repo | Local working project |
| --- | --- | --- |
| Remote | `github.com/mahdimerabti/teach-me-version-1.1.git` | `github.com/adelmerabti/techme.git` |
| Architecture | single Vite SPA with root `src/` | monorepo: NestJS API + React/Vite web + `web-v2` |
| Local HEAD | `7074483` on GitHub `main` | `2e990af` on local `main` |
| Tracked files at checked-out tip | 5 on `main`, 197 on `v1.1` | 157 tracked at HEAD, 389 on disk |
| Backend | none in `main`; Supabase edge functions on `v1.1` | NestJS API with 17 modules |
| Migration naming | `2026*.sql` timestamps | numbered `001`–`015` |

The GitHub blobs are not present in the local object database, and the local root commit already
describes the monorepo. There is no shared ancestry to rely on.

## Branches on GitHub

```text
main
v1.1                         (= feat/ui-ux-redesign)
feat/ui-ux-redesign
fix/admin-rls-responsive-google-oauth
sec-hardening-audit
sec/audit-fixes
sec/hardening-audit
```

`main` contains only `.gitignore`, `README.md`, `src/lib/androidAuth.ts`, `src/lib/supabase.ts` and
`vercel.json`. It is **not a runnable app**. The real application is on `v1.1` and related branches.

## What exists only on GitHub `v1.1`

- `android/` — Capacitor Android shell, Gradle files, manifest, splash/launcher assets.
- `design/` — setup, audit and design-system docs, before/after screenshots, auth prototypes.
- `email-assets/` — Supabase auth email templates.
- `supabase/complete_schema.sql`.
- `supabase/functions/create-chargily-checkout` and `supabase/functions/send-live-push`.
- `supabase/migrations/2026*.sql` — 13 timestamped migrations, including live video rooms,
  whiteboard permissions/objects/storage and security-hardening migrations.
- `src/App.tsx`, `src/components/*`, `src/i18n/fr.ts`, and libraries for API, DB, Chargily,
  security, Firebase, credits, push notifications and Android back navigation.
- `public/fonts/*`, `public/brand/*`, `netlify.toml`, `public/_redirects`, `public/sw.js`.

## What exists only in the local project

- `apps/api/**` — NestJS API, 17 modules, guards, DTOs, logger, audit service, cart module.
- `apps/web/**` — the local inherited v1 React app with admin, booking, payment, chat and student
  areas.
- `apps/web-v2/**` — the remastered app.
- `supabase/migrations/001`–`015`, including the local cart and atomic checkout migrations.
- `docs/**`, `CLAUDE.md`, `DESIGN.md`, `README.md` updates and `tools/export-claude-handoff.ps1`.
- Historical maps: `ADMIN_MAP.md`, `AUTH_MAP.md`, `SCHEMA_MAP.md`, `SECURITY_MAP.md`, etc.

## Commit comparison

| Local file | GitHub `v1.1` file | Difference |
| --- | --- | --- |
| no root `src/App.tsx` | 27,629 chars | different architecture |
| no root `package.json` | 999 chars | GitHub is a single SPA |
| migrations `001`–`015` | timestamped `2026*.sql` | not interoperable |
| no Capacitor Android shell | full `android/` module | GitHub has mobile wrapper |
| no Supabase edge functions | Chargily + push functions | GitHub has edge payment/push flow |
| NestJS API hardening | Supabase RLS/client hardening | different layers |

## What GitHub is useful for

Use the GitHub repo as a **read-only reference** for:

1. Capacitor Android packaging and WebView auth/back-navigation behavior.
2. Design evolution: `design/02-design-system.md`, before/after screenshots and auth prototypes.
3. Post-August v1 features absent locally: live video rooms, whiteboard storage/permissions,
   push notifications.
4. Supabase auth email templates and brand/font assets.
5. Chargily edge-function checkout/webhook flow, for comparison with local `apps/api` payments and
   migration `015`.
6. RLS hardening intent in `20261126210000_security_hardening_audit.sql` and
   `20261128151500_security_audit_hardening.sql`.

## What must come from the local folder

The remaster baseline must remain the local directory:

- `apps/api/**`
- `apps/web/**`
- `apps/web-v2/**`
- `supabase/migrations/001`–`015`
- `docs/**`
- `CLAUDE.md`, `DESIGN.md`, `README.md`, `tools/export-claude-handoff.ps1`

`supabase/complete_schema.sql` from GitHub is **not** a substitute for the numbered migration chain.

## Overwrite risks

1. Cloning GitHub `main` gives a 5-file stub, not an app. Starting remaster work there would discard
   the entire local monorepo.
2. Copying GitHub `v1.1` into the local root injects `package.json`, `src/`, `index.html`, `public/`,
   `netlify.toml`, `android/`, `tsconfig.json` and `vite.config.ts`, shadowing workspace config.
3. Replacing `supabase/migrations` with the timestamped GitHub set destroys `001`–`015`.
4. The local uncommitted cart API/UI, migrations `014`/`015`, API hardening, `apps/web-v2/` and
   `docs/` are one `git clean -fd` away from deletion. Commit or stash before branch surgery.
5. The local `v1.1-sec-fix` branch contains a tracked `.env` in history. Never push or share it.
6. GitHub `v1.1` commits prebuilt Android assets; do not copy them as source.

## Bottom line

Treat the GitHub repository as a **v1.1 archive and UX/mobile/RLS reference only**. Do not use it as
the working baseline for the remaster. The local monorepo is the only correct source for `web-v2`,
the NestJS API and the `001`–`015` migration chain.

## Codebase architecture map (`v1.1` @ `8650a65`)

### Package topology

- Single root package `react-vite-tailwind`, no JS workspaces.
- Scripts: `dev`, `build` (`vite build`), `preview`. No `test`, `lint` or `typecheck`.
- Runtime: React 19.2.3, Supabase JS 2.101, Lucide, Phosphor icons, date-fns, clsx, tailwind-merge.
- Dev: Vite 7.3, TypeScript 5.9 strict, Tailwind 4.1, Capacitor 8.
- Embedded Android module: `com.teachme.app`.
- Vite config allowlists client env vars (Supabase, VAPID, production URL, paid/trial flags,
  Chargily, Firebase-prefixed vars), disables sourcemaps and uses port 5173.

### Entry chain and navigation

- `index.html` — Arabic-first shell, zero-FOUC splash, self-hosted fonts and Jitsi preload.
- `src/main.tsx` — `StrictMode > ErrorBoundary > App`.
- `src/ErrorBoundary.tsx` — Arabic fatal-error screen with reload.
- `src/App.tsx` — top-level `AppState`: `auth | tutor-register | tutor-dashboard | student-app |
  admin-dashboard`. No React Router; navigation is state machines plus tab state.
- `?room=...` deep links are stored in `sessionStorage` and consumed by `LiveMeetingRoom`.
- Role is resolved from `profiles`/`tutors` at `App.tsx:395-405`, with weaker fallbacks noted in the
  security audit.

### Feature inventory

- **Auth/onboarding:** `AuthScreen.tsx`, `SetPasswordModal.tsx`, `TutorRegisterScreen.tsx` (7-step
  tutor onboarding with avatar/ID/certificate uploads).
- **Student app:** `StudentApp.tsx` — 15 screens including home, categories, subjects, levels,
  tutors, tutor profile, booking, payment, success, chat, dashboard, schedule, packages, credit
  history and meeting. Reads `approved_tutors_public`, reviews via RPC, Realtime chat/notifications.
- **Tutor app:** `TutorDashboard.tsx` — home/messages/questions/schedule/profile tabs, DB writes for
  profile/schedule, Realtime subscriptions, live-session RPCs and `LiveMeetingRoom`.
- **Admin:** `AdminDashboard.tsx` — overview/tutors/sessions/finance, moderation, notifications and
  tutor detail modal.
- **Live classroom:** `LiveMeetingRoom.tsx`, `ZoomViewerWidget.tsx`, `meetingService.ts` — Jitsi,
  WebRTC signaling, whiteboard strokes/objects, room chat, participants, draw permissions.
- **Supporting:** `PackagesScreen`, `CreditHistoryScreen`, `CreditBadge`, `MultiSlotCalendar`,
  `JoinSessionButton`, `LiveClassCard`, `VideoUploader`, `TutorVideoIntro`; `db.ts` holds a static
  education catalog while tutors/questions are DB-authoritative.

### Client services and RPC surface

- `src/lib/supabase.ts` — PKCE client, persisted session, auth log redaction, manual `Database` type.
- `src/lib/api.ts` — wrappers for `get_available_slots`, `book_sessions`, `purchase_package`,
  `join_live_session`, `ensure_live_room`, `credit_balance`.
- `src/lib/credits.ts` — packages, balance/history, trial claim, live-join trial spend, purchases.
- `src/lib/bookingsStore.ts` — slot/session DTOs and `book_sessions` calls.
- `src/lib/messagingService.ts` — conversations/messages/read receipts/Realtime.
- `src/lib/pushNotifications.ts` — Web Push subscribe and `send-live-push` invocation.
- `src/lib/firebase.ts` — misleading name: no Firebase SDK, only `gtag` and Notification helpers.
- `src/lib/chargily.ts` — DTOs plus a mock checkout URL; it never calls the real Edge Function.
- `src/lib/androidAuth.ts` — Capacitor Google OAuth/deep-link handling.
- `src/lib/backNavigation.ts` — LIFO back handlers with web history shim.
- `src/lib/security.ts` — UUID/URL/media validation, upload allowlist, password strength, redaction.

Other RPCs used by the client include `claim_free_trial_credits`,
`spend_trial_credit_for_live_join`, `get_tutor_reviews`, `can_i_review_tutor`,
`get_participant_profiles`, `start_tutor_live_session`, `end_tutor_live_session` and
`set_student_draw_permission`.

### Edge Functions

- `supabase/functions/create-chargily-checkout/index.ts` — CORS allowlist, POST-only, JWT auth,
  package ID/payment-method validation, DB-authoritative pricing, Chargily secret/mode, success and
  failure URLs. No client currently invokes it.
- `supabase/functions/send-live-push/index.ts` — CORS allowlist, JWT auth, VAPID secrets, UUID and
  room validation, tutor/admin ownership check, follower lookup, batched notification sends. The
  `.ilike` subject filter and broadcast risk are noted below.

### Database

Authoritative source is `supabase/migrations/`, not `supabase/complete_schema.sql`.

Migrations from `20260709120000` through `20261128151500` add multi-session credits, chat, live
rooms, admin/profile RLS hardening, whiteboard permissions/objects, teacher discovery, real reviews,
security hardening and email-confirmation requirements. The final tables/views include `profiles`,
`tutors`, `schedules`, `packages`, `sessions`, `bookings`, `credit_transactions`, `notifications`,
`questions`, `meeting_history`, `conversations`, `messages`, `rooms`, `room_participants`,
`room_messages`, `whiteboard_strokes`, `whiteboard_objects`, `student_follows`, `push_subscriptions`,
`reviews` and `approved_tutors_public`. Storage buckets: `tutor-videos`, `avatars`, `id-documents`,
`whiteboard-media`.

### Design, i18n, PWA and deployment

- `design/00-setup.md`, `01-audit.md`, `02-design-system.md` plus before/after screenshots and auth
  prototypes. The design docs are historical phase artifacts; current source has drifted.
- Design system documents Teach Blue (`#2563EB`, `#1D4ED8`, `#BFD3FF`, `#EFF6FF`) and 44px targets,
  but current CSS uses self-hosted Alexandria fonts and still has sub-12px text and indigo/violet
  gradients.
- `src/i18n/index.ts` supports `en-GB`, `ar-DZ-u-nu-latn` and `fr-DZ`, with locale number/date
  formatting. `src/i18n/fr.ts` is the French fallback dictionary.
- PWA: `public/sw.js` handles push notifications only; there is no web manifest or offline app-shell
  cache. `public/brand/*` and `public/fonts/*` contain the brand kit and fonts.
- Android: `capacitor.config.json`, `AndroidManifest.xml`, `MainActivity.java` with deep links,
  WebView config and WebRTC permission handling.
- Deployment: `netlify.toml`, `vercel.json` and `public/_redirects` with security headers/CSP and
  SPA rewrites.

### Tests and CI

No `.github/workflows`, no JS test/lint/typecheck scripts. Only Android template tests exist, and
they use the wrong package namespace (`com.getcapacitor.myapp` instead of `com.teachme.app`).

### Strengths and gaps

Strengths: complete role model, end-to-end student loop, rich live classroom, Realtime updates,
RLS/trigger hardening, Arabic-first i18n/RTL with self-hosted fonts, Android shell and deploy headers.

Gaps: no automated tests/CI, stale `complete_schema.sql`, incomplete Chargily wiring, no installable
PWA, misleading `firebase.ts`, no-op `onEditProfile` in `App.tsx:694`, hardcoded admin emails in
migrations, dormant legacy payment UI and Jitsi as an external runtime dependency.

## Security and release-readiness audit (`v1.1` @ `8650a65`)

### Blockers

1. **Tutor PII is publicly readable.**
   `supabase/migrations/20261119220000_fix_admin_rls_teachers_sessions.sql:398-403` creates a
   `tutors` SELECT policy with no `TO` role, so anon can read approved rows containing `email`,
   `phone`, `id_document_url`, `certificates`, `identity_verified` and `meeting_settings`. The
   `approved_tutors_public` view exists to hide these fields, but the base-table grant was never
   revoked. Treat exposure as real until disproven and audit access logs.
2. **Any authenticated user can self-join any live room.**
   `20261117000000_live_video_rooms.sql:113-116` allows a user to insert their own
   `room_participants` row for any `room_id`; `is_room_member()` then treats it as authorization.
   This exposes room state, participants, messages and whiteboard data. Replace direct INSERT with
   a `SECURITY DEFINER` join RPC that verifies enrollment or approved-tutor ownership.
3. **Android OAuth puts tokens in a WebView URL.**
   `MainActivity.java:116-146` and `src/lib/androidAuth.ts:121-139,197-200` concatenate `?code=`
   or `#access_token=` into `webView.loadUrl(...)`. The custom deep-link scheme is not a verified
   HTTPS App Link, no `assetlinks.json` is tracked, implicit tokens are accepted, and third-party
   cookies are enabled. Use PKCE code only, verified App Links and a Custom Tab/Browser flow.
4. **Chargily checkout cannot fulfill purchases.**
   `src/lib/chargily.ts:27-33` is a mock returning `#chargily-sandbox?...`; the real edge function
   exists, but no signature-verified webhook calls `purchase_package`. Missing keys return sandbox
   success instead of an error. Paid plans are hard-disabled in `src/lib/config.ts:8`.

### Major findings

- `book_sessions()` accepts `credit_cost` from client JSON and never debits a balance
  (`20261126210000_security_hardening_audit.sql:201-268`). Students can book at 1 credit and create
  up to 20 slots per call.
- `supabase/complete_schema.sql` is a stale bootstrap with hardcoded admin emails, permissive
  `profiles` policies and `grant execute purchase_package(text) to authenticated`.
- Several `sec/*` branches are separate roots; replaying or merging them can reintroduce
  email-based admin grants. Final migration 010-style hardening must be consolidated.
- `send-live-push/index.ts:100-113,145-160` uses unescaped `.ilike('subject', subject)`, so `%` can
  broadcast to every follower. No rate limit; sequential sends risk timeouts and partial delivery.
- `src/App.tsx:355,399-402` lets `localStorage['tm_pending_oauth_role']` or OAuth metadata override
  the server role, yielding a spoofable tutor/admin UI.
- Duplicate `appUrlOpen` listeners can exchange the same one-time PKCE code twice; OAuth failure is
  ignored and the listener is not cleaned up on cancel.
- Passwords are trimmed at login but not signup (`AuthScreen.tsx:48` vs `:131`), so passwords with
  leading/trailing spaces can never be used.
- Two concurrent session-hydration paths plus 1.8–2s `Promise.race` timeouts drop valid sessions to
  login on slow networks.
- `npm run build` passes, but `npx tsc --noEmit` fails on unused constants in
  `src/lib/chargily.ts:19-20`. There are no `test`, `lint` or `typecheck` scripts and no CI.

### Secrets check

No service-role key, Chargily secret, VAPID private key, hardcoded password, `.env` blob or signing
keystore was found in tracked files or reachable history. Historical blobs did contain a Firebase
Web API key and a legacy Supabase anon JWT/project ref; verify rotation and decommissioning. Current
`src/lib/supabase.ts:4-5` and `src/lib/androidAuth.ts` hardcode production URL/publishable key as
fallbacks, so a missing env var silently targets production.

### Docs vs code

- `design/02-design-system.md` says IBM Plex/Jakarta fonts and no sub-12px text; code uses
  self-hosted Alexandria and has ~130 sub-12px declarations.
- Design doc says indigo/violet gradients are eliminated; `App.tsx:664` and `StudentApp.tsx:1655`
  still use them.
- Design doc requires labels/ARIA on every control; there are only 5 `htmlFor` and ~19 `aria-label`
  across the UI.
- README points developers to the production Netlify URL and omits Capacitor/Supabase/Chargily/Jitsi.
- `design/00-setup.md` freezes the branch as `feat/ui-ux-redesign`; actual work is on `v1.1` with
  heavy auth/RLS changes.

### Build and verification

```text
npm ci                 PASS
npm run build          PASS  ~4m17s, 895.11 kB JS / 248.74 kB gzip, >500 kB warning
npx tsc --noEmit       FAIL  src/lib/chargily.ts:19-20 TS6133
npm test / lint        scripts do not exist
CI                     none in any branch
```

### Fragile flows

- **Auth:** localStorage stores the user object including email/role; role fallback is spoofable;
  client-only 5-attempt lockout; duplicate OAuth listeners; short hydration timeouts; WebView OAuth
  with spoofed Chrome UA.
- **Checkout:** mock client function, disabled paid flag, no webhook, no idempotency or ledger
  linkage; `success_url`/`failure_url` are client-visible; default host is Netlify while deployment
  also targets Vercel.
- **Booking:** client-chosen cost, no balance check, `bookings` policy is `for all` with client-set
  status/price, no timezone column, direct tutor INSERT can overlap sessions.
- **Live rooms:** participant self-join, sequential push sends, Jitsi third-party script, no
  capacity or moderation controls.

### A11y / i18n / RTL

- Static `lang="ar" dir="ltr"` in `index.html:2` is corrected only after React mount.
- French falls back to English for many of the ~196 bilingual `t()` calls; push payloads are
  English-only.
- Sparse labels/ARIA, ~22 swallowed exceptions, no consistent error/empty/loading feedback.
- Physical `ml-/mr-/pl-/pr-/left-/right-*` classes are used in RTL layouts instead of logical
  properties; `<bdi dir="ltr">` is documented but not systematic.
- No web manifest despite PWA meta tags and push-only `sw.js`; the app is not installable as a PWA.
- `og:image` points to a nonexistent `/assets/og-image.png`.

### Go / no-go for the GitHub v1.1

**NO-GO for market release.** Minimum gate to reconsider: fix the four blockers, prove them with
anon/tutor/student RLS integration tests and a device-level OAuth test, implement and replay-test a
signature-verified Chargily webhook, add typecheck/tests to CI, and re-run visual/a11y verification
at four viewports.
