> ✏️ **MODIFIED (revision 2).** Read `tasks/STATUS.md` for what changes: shared leader backend, one Vercel project (web only), no API project.

# T11 — Vercel deployment: staging then production  (HUMAN)

Read ADR 006 and the current Vercel docs for NestJS (`vercel.com/docs/frameworks/backend/nestjs`) and project settings before starting.

## Human steps
1. Vercel: import the repo twice. Project `teachme-web`: Root Directory `apps/web-v2`. Project `teachme-api`: Root Directory `apps/api`. Use a plan that permits commercial use for production.
2. Environment variables (mark secrets "Sensitive"; never `VITE_*` for secrets):
   - web: `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable/anon only), `VITE_DEMO_MODE=false`.
   - api: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN`, `CHARGILY_API_KEY`, `CHARGILY_SECRET_KEY`, `CRON_SECRET`, `APP_URL`.
   - Preview scope → staging Supabase values; Production scope → production values. Different keys.
3. Domains: `app.<domain>` → web, `api.<domain>` → api. Add the Supabase Auth redirect URLs for both.
4. Turn on Vercel Deployment Protection for previews, Firewall rate-limit rules for `/api/v1/auth/*` and the webhook path (allow Chargily), and Observability.

## Agent steps
1. Verify `apps/web-v2/vercel.json` rewrite works (deep link `/tutors/abc` returns the app, `/assets/x.js` is not rewritten) on a preview.
2. Verify `apps/api/vercel.json` `regions` is accepted by current docs; if not, set the region in project settings and delete the key.
3. Confirm the API boots from `src/main.ts` with `rawBody:true`, `/api/v2/health` is 200, CORS rejects an unknown origin, cold-start time is recorded.
4. Write `docs/DEPLOY.md`: every env var (name, scope, where to get it), promotion order, rollback ("Instant Rollback" in Vercel for code; forward-fix for DB), and the post-deploy smoke test.
5. Add `/status` smoke script `scripts/smoke.sh <base-url>` (health, tutors list, 404 route, CORS preflight).

## Verify
Smoke script green on staging and, after owner approval, production; rollback drill performed once on staging (record the time it took).
