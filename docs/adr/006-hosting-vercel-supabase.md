# ADR 006 — Hosting: Vercel (web + API) and Supabase (data)

Status: accepted · Date: 2026-11-30

- Two Vercel projects from one repo: `teachme-web` (root `apps/web-v2`, Vite static) and `teachme-api` (root `apps/api`,
  NestJS zero-config; entry `src/main.ts` with `bootstrap()` + `app.listen()` as today; region `cdg1`).
- Two Supabase projects: `teachme-staging` and `teachme-prod`, nearest EU region. Vercel *Preview* env → staging;
  *Production* env → prod. Never share keys between them.
- Domains: `app.<domain>` (web), `api.<domain>` (API). CORS is an exact-origin allow-list; previews allowed only in the
  Preview environment through a strict regex.
- Bearer-token auth (no cookies) keeps CORS and CSRF simple.
- Large uploads (receipts, tutor documents) never pass through a function: the API authorizes, then returns a signed
  Supabase Storage upload URL. Buckets are private; downloads use short-lived signed URLs.
- Webhooks: `NestFactory.create(AppModule, { rawBody: true })`; verify signature on the raw bytes before parsing.
- Cron (expiring unpaid bookings, reminders) uses Vercel Cron on production only, protected by `CRON_SECRET`.
- Migrations are applied by the owner or CI with `supabase db push` to staging first, then production. Never from a laptop to prod.
- Rollback: Vercel instant rollback for code; forward-fix migrations (never edit applied ones); verified restore drill for data.
