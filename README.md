# Teach Me — منصة التعليم الجزائرية

A full-stack educational platform connecting Algerian students with qualified tutors for online sessions. Built with NestJS (API) + React/Vite (web app), with Supabase backend.

## Architecture

```
techme/
├── apps/
│   ├── api/          # NestJS backend (shared by v1 and v2)
│   ├── web/          # v1 React + Vite PWA — preserved
│   └── web-v2/       # remastered React + Vite PWA — current work
├── docs/             # SPEC, ADRs, handoff, architecture, verification
├── supabase/
│   └── migrations/   # Database schema + RLS policies (001–015)
└── .github/
    └── workflows/    # CI/CD pipeline
```

## Tech Stack

**Backend:** NestJS 11, TypeScript, Supabase (PostgreSQL + Auth), Throttler, Helmet
**Frontend:** React 19, Vite 8, TypeScript 5.9, TailwindCSS 4, Lucide icons
**Infrastructure:** PWA (service worker + manifest), GitHub Actions CI/CD, Chargily (Algerian payments)

## Quick Start

```bash
# Install dependencies
cd apps/api && npm install
cd apps/web && npm install

# Run in demo mode (no Supabase needed)
cd apps/web && npm run dev
# → opens http://localhost:5173 with mock accounts:
#   student@demo.com / student
#   teacher@demo.com / teacher
#   admin@demo.com / admin

# Run API (requires Supabase credentials in .env)
cd apps/api && npm run start:dev
```

## Remastered v2 — start here

`apps/web-v2` is a parallel rebuild focused on trust, reliability and AR/FR/EN with first-class
RTL. v1 remains runnable and must not be removed without explicit approval.

```bash
cd apps/web-v2
npm install
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# → http://127.0.0.1:4173/
```

Use `preview` after `npm run build`; the local Vite dev optimizer can hit a memory error.

For a full agent/code review handoff, read:

- `CLAUDE.md`
- `docs/HANDOFF.md`
- `docs/CODE_MAP.md`
- `docs/ARCHITECTURE.md`
- `docs/BUILD_AND_VERIFY.md`
- `docs/KNOWN_GAPS.md`

## Features

- **Multi-role auth** — Student / Teacher / Admin with role-based dashboards
- **Tutor discovery** — Browse/search tutors, view profiles, check availability
- **Course booking** — Live sessions with Zoom integration
- **Payments** — Algerian payment methods (CCP, BaridiMob, Chargily)
- **Live sessions** — Embedded Q&A, Zoom rooms
- **Admin panel** — Manage users, courses, payments, resources
- **PWA** — Installable, offline-ready progressive web app
- **Profile & settings** — Edit profile, change password, dark mode, language (AR/FR/EN)

## Demo Credentials

| Role    | Email              | Password |
|---------|--------------------|----------|
| Student | student@demo.com   | student  |
| Teacher | teacher@demo.com   | teacher  |
| Admin   | admin@demo.com     | admin    |

## Environment Variables

Copy `.env.example` files in both `apps/api/` and `apps/web/` to `.env` and fill in your Supabase credentials.
