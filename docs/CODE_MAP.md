# Code map

This is a source tour for `apps/web-v2`, `apps/api` and `supabase/migrations`. Read the real files
after this index.

## 1. `apps/web-v2` source tree

```text
apps/web-v2/
  .env.example
  index.html
  package.json
  package-lock.json
  tsconfig.json
  vite.config.ts
  public/
    icon.svg
    manifest.webmanifest
    robots.txt
    sw.js
  src/
    main.tsx
    app/
      ErrorBoundary.tsx
      NotFoundPage.tsx
      routes.tsx
      ServerErrorPage.tsx
      usePageTitle.ts
    config/
      env.ts
    features/
      content/SimplePage.tsx
      home/HomePage.tsx
      tutors/
        api.ts
        demo-data.ts
        filters.test.ts
        TutorCard.tsx
        TutorListPage.tsx
        TutorProfilePage.tsx
        types.ts
    shared/
      i18n/
        ar.ts
        en.ts
        fr.ts
        index.ts
        provider.tsx
      lib/
        cn.ts
        format.test.ts
        format.ts
        http.ts
      theme/provider.tsx
      ui/
        AppShell.tsx
        Badge.tsx
        Button.tsx
        Card.tsx
        Controls.tsx
        Input.tsx
        States.tsx
        StatusTimeline.tsx
        StyleGuidePage.tsx
    styles/
      index.css
      tokens.css
    test/setup.ts
```

## 2. Entry points and router

### `index.html`

- `lang="fr" dir="ltr"` by default.
- Inline pre-hydration script reads `localStorage['teachme.lang']`, whitelists `ar|fr|en`, and sets
  `<html lang>` / `<html dir>` before React mounts.
- Links manifest, icon and `theme-color`.
- Mounts `<div id="root">` and `/src/main.tsx`.

### `src/main.tsx`

Provider stack:

```text
StrictMode
  ErrorBoundary
    ThemeProvider
      I18nProvider
        QueryClientProvider
          AppToaster + RouterProvider
```

Query defaults: `staleTime 30_000`, `retry 1`, `refetchOnWindowFocus false`; mutations `retry 0`.
Sonner toaster is bottom-center with a close button and follows the theme. Service worker is
registered only in production.

### `src/app/routes.tsx`

`createBrowserRouter`, one parent route `/` with `AppShell`, a route-level `errorElement` rendering
`ServerErrorPage`, and lazy children wrapped in a branded `PageSkeleton`.

| Route | Source |
| --- | --- |
| `/` | `features/home/HomePage.tsx` |
| `/tutors` | `features/tutors/TutorListPage.tsx` |
| `/tutors/:id` | `features/tutors/TutorProfilePage.tsx` |
| `/style-guide` | `shared/ui/StyleGuidePage.tsx` |
| `/courses` | `features/content/SimplePage.tsx` (`courses`) |
| `/bookings` | `features/content/SimplePage.tsx` (`bookings`) |
| `/payments` | `features/content/SimplePage.tsx` (`payments`) |
| `/referrals` | `features/content/SimplePage.tsx` (`referrals`) |
| `/help` | `features/content/SimplePage.tsx` (`help`) |
| `/legal/terms` | `features/content/SimplePage.tsx` (`terms`) |
| `/legal/privacy` | `features/content/SimplePage.tsx` (`privacy`) |
| `/error` | `app/ServerErrorPage.tsx` |
| `*` | `app/NotFoundPage.tsx` |

`src/app/usePageTitle.ts` sets `document.title = "<title> — Teach Me"`.

## 3. Feature slices

### `features/home/HomePage.tsx`

Static trust-focused landing page:

- Hero with CTA to `/tutors`.
- "What you can verify before paying" panel.
- Three-step how-it-works section.
- Six subject chips linking to `/tutors?subject=<slug>`.
- Guarantee and "become a tutor" cards.

### `features/tutors/`

| File | Responsibility |
| --- | --- |
| `types.ts` | Domain constants (`tutorTiers`, `tutorLevels`, `verificationStatuses`, `subjects`, `levels`, `emptyFilters`) and Zod schemas (`tutorSummarySchema`, `tutorSearchSchema`, `reviewSchema`, `tutorProfileSchema`); inferred `TutorSummary` / `TutorProfile` types. |
| `api.ts` | Pure `filterTutors()` (subject, level, tier, query over name/city/subjects), plus `searchTutors()` and `getTutorProfile()`. Demo mode short-circuits to local data; otherwise calls `/api/v2/tutors…` with Zod validation. `404` maps to `null`. |
| `demo-data.ts` | Six explicitly labelled sample tutors: Amel Bouzid, Karim Haddad, Sophie Benali, Yacine Mekhalfi, Lina Cherif, Omar Bensalem. Includes `toSummary()` projection. |
| `TutorListPage.tsx` | URL-state filters (`q`, `subject`, `level`, `tier`) via `useSearchParams`, TanStack `useQuery`, clear-filters CTA, skeleton/error/empty/results states, `aria-live` result count. |
| `TutorCard.tsx` | Initials avatar, tier + verification badges, subject badges, rating/lesson count, DZD price and profile link. |
| `TutorProfilePage.tsx` | Query by ID, header, badges, about, verification criteria, specific reviews, sticky booking aside. Booking CTA is currently a stub that fires a Sonner info toast. |

### `features/content/SimplePage.tsx`

Seven variants:

- `courses | bookings | payments | referrals` → localized empty state with CTA to tutors.
- `help | terms | privacy` → static localized content cards.
- Help includes `mailto:support@teachme.dz`.
- Terms/privacy copy is explicitly marked as a draft needing legal review.

## 4. Shared UI primitives

All under `src/shared/ui/`.

| Component | Props / behavior |
| --- | --- |
| `AppShell` | No props. Skip link, demo banner, glass header, logo, language/theme controls, primary nav, `<main id="main" tabIndex={-1}>`, footer. |
| `Button` | Extends `ButtonHTMLAttributes`; `variant: primary\|secondary\|ghost\|danger`, `size: sm\|md\|lg`, `loading?`. Defaults `type="button"`, disables on loading, sets `aria-busy`. Exports `buttonClasses()` for links. |
| `Badge` | `tone: verified\|neutral\|professional\|community\|warning\|danger`, `icon?`, `children`, `className?`. `VerifiedBadge` wraps tone `verified` + `BadgeCheck`. |
| `Card` / `Skeleton` | `Card` wraps `surface-card p-5 md:p-6`; `Skeleton` is `aria-hidden` and content-shaped. |
| `Controls` | `LanguageSwitcher` select with sr-only label; `ThemeToggle` cycles `light → dark → system`. |
| `Input` / `Textarea` | Visible label, helper, error, `useId()`, `aria-invalid`, `aria-describedby`, `role="alert"`. Currently unused by page code. |
| `States` | `EmptyState({title, body, action?})`; `ErrorState({onRetry?, message?})` with `role="alert"`. |
| `StatusTimeline` | `{steps, current}`; derives done/active/upcoming, sets `aria-current="step"`. Currently only in the style guide. |
| `StyleGuidePage` | Live catalog of color tokens, type scale, button variants/states, empty/error/skeleton/badges and a five-step timeline. |

`src/shared/lib/cn.ts` composes `clsx` + `tailwind-merge`.

`src/shared/theme/provider.tsx` persists `teachme.theme`, listens to `prefers-color-scheme`, and
toggles `.dark` on `<html>`.

## 5. i18n and formatting

Files: `src/shared/i18n/{fr,en,ar,index,provider}`.

- `fr.ts` is canonical: flat key map `as const`; `MessageKey = keyof typeof fr`.
- `en.ts` and `ar.ts` are `Record<MessageKey, string>`; all three have 121 matching keys.
- Namespaces: `nav`, `action`, `brand`, `home`, `subject`, `demo`, `common`, `tutor`, `style`,
  `footer`, `level`, `outcome`, `content`.
- `index.ts` exports `ar`, `fr`, `en`, locale metadata (`rtl` for Arabic) and `isLang()`.
- `provider.tsx` reads/persists `teachme.lang`, sets `<html lang>` / `<html dir>`, and provides
  `t(key, values?)` with simple `{placeholder}` interpolation.
- `format.ts`: `formatDzd(minorUnits, lang)` uses `ar-DZ|fr-DZ|en-DZ` and suffixes `د.ج` / `DA`;
  `formatDate()` uses `ar-DZ|fr-DZ|en-GB`.

## 6. Config, build and tests

- `package.json` scripts: `dev`, `build` (`tsc --noEmit && vite build`), `typecheck`, `lint`
  (alias of typecheck), `test`, `test:watch`, `preview`.
- `vite.config.ts`: `@ → src` alias; dev port 5174; `/api → http://localhost:3001` proxy; build
  `outDir: dist`, `sourcemap: false`, `chunkSizeWarningLimit: 500`; `manualChunks` splits React
  and TanStack Query. Vitest uses jsdom, `src/test/setup.ts`, `css: true`, `maxWorkers: 1`.
- `tsconfig.json`: ES2022, bundler resolution, React JSX, `strict`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noEmit`, paths `@/* → src/*`.
- `src/config/env.ts`: zod-validated env: `VITE_DEMO_MODE` (default true), `VITE_API_URL`
  (default `http://localhost:3001`), optional `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- Tests:
  - `features/tutors/filters.test.ts` — 4 tests for pure filtering.
  - `shared/lib/format.test.ts` — 3 assertions for DZD/date formatting.
- `src/test/setup.ts` — Testing Library cleanup after each test.

## 7. PWA and public assets

- `public/manifest.webmanifest` — standalone app, `lang: ar`, `dir: rtl`, `#2563EB` theme,
  `#F8FAFC` background; icons `icon-192`, `icon-512`, `icon-maskable-512`, `icon.svg`.
- `public/icon.svg`, `favicon-16/32`, `favicon.ico`, `apple-touch-icon.png`, `og-image.png` (1200×630)
  — all generated/derived from the leader's brand kit in `public/brand/`.
- `public/sw.js` — cache `teachme-v2-3`, network-first navigations with `/index.html` fallback,
  cache-first same-origin GETs, bypasses `/api/` and non-GET requests.
- `public/robots.txt` — `User-agent: * / Allow: /`.
- Fonts are self-hosted: Alexandria variable woff2 (Arabic, Latin, Latin-ext) in `public/fonts`,
  declared in `src/styles/fonts.css`; the Arabic and Latin subsets are preloaded in `index.html`.

## 8. Notable gaps in this slice

- Five nav routes are placeholders; no real auth, booking, payment or referral flow.
- Booking CTA is a toast stub.
- `Input`, `Textarea` and `StatusTimeline` are built but unused by product pages.
- `RouteErrorPage` is exported but unused; `ErrorBoundary` fallback is English-only.
- Some English strings remain outside dictionaries (`Language`, `Theme: …`, `Status`, style-guide
  sample labels).
- Demo tutor bios/reviews are French regardless of locale.
- `subject` URL param is not whitelist-validated.
- No component/network/router/i18n/theme tests despite Testing Library being installed.
- No ESLint config; `lint` is only typecheck.

## 9. `apps/api` source map

All REST routes are prefixed with `/api/v1` (`src/main.ts:27`). There are 87 endpoints across 15
feature modules. Shared code is in `src/common/`.

### Modules and controllers

| Module | Controller / responsibility |
| --- | --- |
| `auth` | Register, login, Google sign-in, forgot/reset/change password. Public auth routes use strict throttles, unified errors, backoff and a honeypot field. |
| `users` | Profile read/update with an allow-list and sanitization; admin user list. |
| `tutors` | Public verified-tutor list/detail/reviews, tutor dashboard stats, tutor create/update. |
| `courses` | Public course list/detail with sections/materials/related courses; admin CRUD. |
| `bookings` | Role-scoped list/stats, create, status update, post-session reviews. |
| `payments` | Payment lists, HTML receipt, payment creation with server-side amount check, admin verify. |
| `questions` | Student questions and tutor answers with ownership checks. |
| `notifications` | Cursor-paginated notifications, mark one/all read. |
| `admin` | Controller-wide `AuthGuard + RolesGuard(admin) + AdminPermissionGuard`; 27 permission-scoped routes for moderation, users, flags, audit, tickets, refunds, resources, releases. |
| `resources` | Library list/detail, admin CRUD, signed upload URL, attach resource to booking. |
| `wishlists` | Owner-scoped wishlist add/list/remove. |
| `certificates` | Owner-scoped certificate list/get and escaped HTML generation. |
| `chat` | Participant-scoped conversations and messages with DTO validation. |
| `referrals` | Referral code bootstrap, list and claim. |
| `cart` | Cart read/add/update/remove and atomic checkout via RPC. |

### Cross-cutting files

- `src/main.ts` — global `ValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`), global
  `ThrottlerGuard`, Helmet, CORS, `/api/v1` prefix.
- `src/app.module.ts` — 60 req/min global throttle, `APP_GUARD` registration, 15 feature modules.
- `src/common/pagination.dto.ts` — offset and cursor pagination contracts.
- `src/common/roles.guard.ts`, `permissions.decorator.ts`, `admin-permission.guard.ts` — role and
  fine-grained admin permissions. The admin guard now fails closed.
- `src/common/sanitizer.ts` — text sanitization and PostgREST-safe search escaping.
- `src/common/logger.ts` — batched log queue to the `logs` table with console fallback.
- `src/common/audit.service.ts` — non-fatal audit writes to `audit_log`.
- `src/common/http-exception.filter.ts` — normalized error envelope.
- `src/config/supabase.ts` — exports an anon client and a lazily-created service-role admin client.

## 10. Migrations 001–015

| Migration | Summary |
| --- | --- |
| `001_schema.sql` | Base tables, indexes. |
| `002_rls_policies.sql` | RLS on 8 base tables; `logs` is not included. |
| `003_seed.sql` | Demo profiles, tutors, schedules, courses, notification. |
| `004_resources.sql` | `resources`, resource enum and booking FK. |
| `005_schema_enrichment.sql` | Enums, columns, sections/materials/questions, reviews, wishlists, settings, certificates. |
| `006_rls_policies_v2.sql` | RLS for enriched tables. |
| `007_seed_update.sql` | Enriched seed data, rating recompute. |
| `008_password_resets.sql` | Hashed reset tokens with service-role-only RLS. |
| `009_pagination_indexes.sql` | Pagination/composite indexes. |
| `010_admin_panel.sql` | Admin permissions, audit log, feature flags, tickets, app versions. |
| `011_realtime.sql` | Realtime publication for questions/bookings/notifications. |
| `012_live_chat.sql` | Conversations, messages, participant RLS and realtime. |
| `013_referrals.sql` | Referral codes and referrals with uniqueness. |
| `014_cart_checkout.sql` | Carts and cart items with price snapshots and owner RLS. |
| `015_checkout_atomicity_refunds.sql` | Refund enum/columns, `checkout_requests`, atomic `checkout_cart` RPC, service-role-only execute. |

`015` has not been applied to a live database or integration-tested. Treat checkout as unverified.

## 11. Data model highlights

- `auth.users` 1:1 `profiles`, 1:1 `tutors`; a user can be a student, tutor or admin.
- `tutors` 1:N `schedules` and `courses`; `courses` 1:N sections → materials and questions.
- `bookings` references student/tutor/course and optionally a resource; it is 1:1 with `payments`,
  `reviews` and `certificates`.
- `carts` is 1:1 with a user; `cart_items` snapshot price and are unique per cart/course.
- `checkout_requests.request_key` stores idempotent checkout responses.
- `conversations` is unique per student/tutor pair; `messages` belong to a conversation.

## 12. API reliability fixes already applied

- Raw password-reset tokens are never returned; tokens are hashed with a 15-minute TTL and marked
  used after success.
- `ThrottlerGuard` is global, so `@Throttle()` decorators are effective.
- `AdminPermissionGuard` denies missing/empty permission data and supports explicit permissions or
  `*`.
- Payment amounts are checked against `bookings.total_price` server-side.
- `checkout_cart` is an atomic, idempotent, service-role-only RPC with row locks and seat checks.
- Refund columns and `refunded` payment status exist in migration 015.
- Admin search is sanitized before PostgREST `.or()` filters.
- Impersonation fails closed.
- Certificate HTML escapes every interpolated value.
- Chat and wishlist inputs have DTO validation.

## 13. High-risk API gaps verified from source

These are **not fixed**. Claude should treat them as the first review targets.

1. **Anon Supabase client has no per-request JWT.** `src/config/supabase.ts:34` creates a single
   anon-key client. RLS policies in migrations 002/006 require `auth.uid()` or an admin JWT, so
   real authenticated flows can be denied unless the API forwards the caller JWT or uses the
   service-role client where authorization is already enforced in guards/services.
2. **`profiles.email` does not exist.** `auth.service.ts` forget/change-password paths query it, but
   no migration adds it. Password reset delivery is also not implemented end-to-end.
3. **Super-admin semantics conflict with the permission guard.** Migration 010 documents
   `admin_permissions = NULL` as super admin, but `admin-permission.guard.ts:24-30` denies null or
   empty arrays. A real signed/audited override is needed.
4. **Direct booking price is client-controlled.** `bookings.controller.ts:9-15` accepts
   `total_price` and the service inserts it verbatim. Payment validation compares against that value,
   so a student can self-price. Direct booking also bypasses checkout seat checks.
5. **`logs` has no RLS.** `001_schema.sql:124-130` creates it; 002/006 do not enable RLS. The logger
   writes emails/user IDs/meta with the public anon key.
6. **Admin endpoints accept raw `any` bodies.** Many `admin.controller.ts` routes bypass
   `ValidationPipe`; unvalidated page/limit values and arbitrary fields reach services.
7. **Receipt HTML has unescaped interpolations** (`payments.service.ts:89-94`) and an inline
   `onclick` blocked by Helmet CSP.
8. **Certificate URLs are public and non-expiring**, exposing student names.
9. **Refund logic is incomplete**: partial refunds mark the payment `refunded`, do not accumulate,
   and no gateway/webhook integration exists.
10. **No API test suite.** `scripts/test-pagination-boundaries.ts` duplicates DTO definitions
    instead of importing the real contract.
