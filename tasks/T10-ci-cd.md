# T10 — CI/CD gates  (HUMAN for GitHub settings)

1. Commit lockfiles for `apps/api`, `apps/web`, `apps/web-v2` (CI uses `npm ci`). Pin Node 22 in `engines` and `.nvmrc`.
2. Keep `.github/workflows/ci.yml` as the single gate (db, api, web-v2, web-v1, secrets). No `|| true`, no `continue-on-error`.
3. Add `.github/dependabot.yml`: weekly npm for each app + github-actions; group minor/patch.
4. Add `supabase-staging.yml` (manual `workflow_dispatch`): `supabase db push` to staging using secrets `SUPABASE_ACCESS_TOKEN`, `STAGING_DB_PASSWORD`, `STAGING_PROJECT_REF`. Production push stays a manual owner action.
5. Human: GitHub → Settings → Branches: protect `main` (PR required, all CI checks required, no force-push); Settings → Secrets: add the three above; enable secret scanning + push protection.
6. Vercel Git integration handles previews/production deploys; CI does not deploy.

## Verify
A deliberately failing test on a throw-away PR turns CI red and blocks merge (screenshot/log), then revert.
