# Architecture — Teach Me v2

## System context

```mermaid
flowchart LR
  B[Browser / PWA\napps/web-v2] -->|REST + JSON| A[NestJS API\napps/api]
  B -->|static assets| S[Static host\nnot chosen yet]
  A -->|SQL / RLS / Storage| DB[(Supabase\nPostgres + Auth + Storage)]
  V1[apps/web v1\npreserved] -->|existing REST| A
```

- `apps/web-v2` is a client-side SPA. It does not own business rules.
- `apps/api` is the shared application boundary for v1 and v2. Changes must remain compatible
  with v1 clients.
- Supabase is the system of record for profiles, tutors, courses, bookings, payments, chat,
  reviews and storage.
- v1 stays deployed and runnable until explicit cutover approval.

## Frontend layers

```text
apps/web-v2/src/
  app/          router, error boundary, entry composition
  features/     product slices: home, tutors, content
  shared/       ui kit, i18n, config, lib, theme/query providers
  styles/       tokens.css (source of truth), index.css (globals/utilities)
```

Dependency direction: `app → features → shared`. `shared` must not import from `features`.

### Runtime composition

- `main.tsx` mounts React, `QueryProvider`, `ThemeProvider`, `I18nProvider`, `Toaster` and the
  router.
- `routes.tsx` lazy-loads each page and wraps it in a branded Suspense skeleton.
- Route-level `errorElement` renders `ServerErrorPage`; unmatched paths render `NotFoundPage`.
- `AppShell` owns the demo banner, header, primary nav, language/theme controls, `<main>` and
  footer.

### State

| State | Owner | Notes |
| --- | --- | --- |
| Server data | TanStack Query | Typed HTTP client; loading/error/empty states required in each feature |
| Filters | URL search params | Tutor list is shareable/back-button safe |
| Language | `I18nProvider` + `localStorage('teachme.lang')` | Sets `<html lang>` and `<html dir>` |
| Theme | `ThemeProvider` + localStorage | `.dark` class drives the same token set |
| Form state | React Hook Form + zod | Used as forms are added; schemas are the boundary contract |

### i18n / RTL flow

```mermaid
flowchart LR
  UI[Component calls t(key)] --> D[Locale dictionary FR/EN/AR]
  P[I18nProvider] --> H[html lang + dir]
  H --> C[CSS logical properties]
  D --> S[String interpolation + bdi for mixed direction]
```

- Arabic is not an afterthought: `dir="rtl"` is set on the root element.
- CSS uses `ms/me`, `ps/pe`, `start/end`; hardcoded left/right is forbidden.
- Directional Phosphor icons are flipped in RTL; universal icons (clock, play, logo) are not.

## Design system

- `DESIGN.md` is the contract; `src/styles/tokens.css` is the executable source of truth.
- One accent (`#4F46E5` light / `#A5B4FC` dark) restored from v1.
- Semantic colors are separate from branding.
- Components live in `src/shared/ui/` and must implement default, hover, focus-visible, active,
  disabled, loading, empty, error and success states where applicable.
- Motion is transform/opacity only, 120–300 ms, respecting `prefers-reduced-motion`.

## API boundary

- NestJS modular monolith. Each domain has controller → service → Supabase client.
- `AuthGuard` protects authenticated routes; admin routes add permission guards.
- DTOs use `class-validator`; pagination uses a shared offset helper.
- `ThrottlerGuard` is registered globally so `@Throttle()` decorators are effective.
- Admin authorization fails closed when permission data is missing.
- Payment amounts are validated against `bookings.total_price` server-side.

## Checkout transaction

```mermaid
sequenceDiagram
  Client->>API: POST /cart/checkout { payment_method, idempotency_key? }
  API->>DB: rpc.checkout_cart(user, method, txn, receipt, key)
  DB->>DB: lock cart row
  DB->>DB: replay stored response if key exists
  DB->>DB: decrement seats atomically
  DB->>DB: insert bookings + payments
  DB->>DB: delete cart items
  DB-->>API: { bookings, payments, total }
  API-->>Client: same shape as v1
```

This replaces the former non-atomic loop. The API generates a key from the user ID plus the
client `idempotency_key`, `transaction_id`, or a random UUID when none is supplied.

## Security boundaries

- Client-provided IDs, amounts and roles are never trusted.
- Authorization is enforced in the API and in Supabase RLS.
- Service-role key is used only server-side for admin/checkout operations.
- Search input is sanitized before constructing PostgREST `.or()` filters.
- Certificate HTML escapes every dynamic value.
- Password reset tokens are never returned in an API response.
- Impersonation fails closed until a real signed flow exists.

## Failure behavior

- HTTP errors are typed at the client boundary and rendered by shared `ErrorState`.
- Route chunk failures render the branded `ServerErrorPage`, not React Router's default screen.
- Empty lists show explanation + one CTA.
- Skeletons are content-shaped; no spinner-only loading.

## Deployment shape (not yet chosen)

The intended shape is a static SPA, the NestJS API as a container/serverless service, and hosted
Supabase. No provider has been selected and no runbook exists yet. See `docs/KNOWN_GAPS.md`.
