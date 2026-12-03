# ADR 002 — v2 frontend stack

Date: 2026-11-27
Status: Accepted

## Context

v2 must be mobile-first, bilingual RTL/LTR, fast on constrained connections, and maintainable by one
developer. The repo already uses Vite + React + TypeScript + Tailwind and has a NestJS/Supabase
backend. Replacing the whole stack would add operational risk without solving trust or reliability.

## Options

1. **Next.js App Router** — SSR/SEO built in, but a new deployment model and a second router paradigm
   in the monorepo. SEO value is low for an authenticated marketplace; public tutor profiles can be
   handled later with metadata + pre-rendering.
2. **Keep Vite + React, add typed server-state and form layers** — preserves the existing toolchain,
   gives a clean v2 entry point, and keeps the PWA story simple.
3. **New framework (SvelteKit / Nuxt)** — clean slate, but no shared code with v1 and a new language
   ecosystem for the maintainer.

## Decision

Option 2. `apps/web-v2` uses:

| Concern | Choice | Verified at decision time |
|---|---|---|
| Build | Vite 8 | 8.4.0, MIT |
| UI | React 19 | 19.3.1, MIT |
| Language | TypeScript strict | — |
| Styling | Tailwind CSS 4 + CSS custom-property tokens | 4.3.5, MIT |
| Routing | React Router 7 declarative mode | 7.18.7, MIT |
| Server state | TanStack Query 5 | 5.108.4, MIT |
| Forms | React Hook Form 7 + Zod 4 resolver | 7.92.0 / 4.6.7, MIT |
| Toasts | Sonner 2 | 2.0.8, MIT |
| Icons | lucide-react (one set, one stroke width) | 1.82.0, ISC |
| Backend | existing NestJS API + Supabase Auth, additive changes only | — |

All versions were checked with `npm view <pkg> version license` on 2026-11-27. Context7 was not
available in this environment; library APIs are verified against installed type definitions and
official docs before use. No API or prop is invented.

## Consequences

- Initial JS budget: < 200 KB gzip; routes lazy-loaded; no barrel imports of lucide icons.
- Every network call goes through a typed client and TanStack Query; no ad-hoc `useEffect` fetching.
- Zod schemas are shared between form validation and API response parsing where practical.
- Backward compatibility with v1 is mandatory; new API routes are additive.
