# T08 — Front-end hardening (F15, F18, F20, F21)

1. `env.ts`: `VITE_DEMO_MODE` default `false`; a Vite plugin (`vite.config.ts`) throws when `VERCEL_ENV==='production'` and demo mode is true, and when
   `VITE_API_URL` is empty. Visible "Demo data" banner whenever demo mode is on.
2. Service worker: cache a navigation response only if `response.ok`; version the cache; never cache `/api/*`; add an offline page; test with DevTools offline.
3. Accessibility: fix skip-link text, one `h1` per route, focus management on route change, `aria-live` for toasts/errors, contrast ≥ 4.5:1, touch targets ≥ 44 px,
   `prefers-reduced-motion`. Run axe on every route (CI).
4. i18n: no string literals in components (add an ESLint rule or a grep test); plural/number/date formatting via `Intl` per locale; Western digits default for DZ.
5. Fonts: self-host WOFF2 subsets (Latin + Arabic) with `font-display: swap`; remove Google Fonts; preload the critical one.
6. SEO: prerender public routes (`/`, `/tutors`, `/tutors/:id`, legal pages) at build with a small script or `vite-plugin-ssg`-style approach; per-route `<title>`, description, canonical,
   `hreflang`, OpenGraph, JSON-LD (`Person`/`Service` for tutors, no fake ratings), `sitemap.xml`, `robots.txt`. If prerender is too heavy, document the decision and schedule Next.js for public pages.
7. Add CSP to `apps/web-v2/vercel.json` once domains are known: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://<supabase-ref>.supabase.co; connect-src 'self' https://api.<domain> https://<supabase-ref>.supabase.co wss://<supabase-ref>.supabase.co; frame-src https://meet.jit.si; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` — ship as `Content-Security-Policy-Report-Only` for one week, then enforce.

## Verify
`npm run typecheck && npm test && npm run build && node ../../scripts/check-bundle-size.mjs dist 200`; Lighthouse mobile ≥ 95 on three routes (paste scores); axe has 0 serious violations.
