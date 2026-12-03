> ✏️ **MODIFIED (revision 2).** Read `tasks/STATUS.md` for what changes: shared leader backend, one Vercel project (web only), no API project.

# T02 — Supabase backbone: projects, config, auth, storage, advisors  (HUMAN + agent)

## Human steps
1. Create two Supabase projects: `teachme-staging`, `teachme-prod` (nearest EU region). Note: free projects pause when idle and
   lack backups; production needs a paid plan before launch (check current terms).
2. Authentication → URL configuration: Site URL = `https://app.<domain>` (prod) / staging URL; add redirect URLs for local
   dev and Vercel previews (`https://teachme-web-*.vercel.app` only on staging).
3. Authentication → SMTP: configure a real sender domain (SPF/DKIM) — the built-in mailer is rate-limited and not for production.
4. Providers: enable Email (confirm email ON), Google (client id/secret from Google Cloud). Set password min length ≥ 8,
   leaked-password protection if the plan offers it, JWT expiry 3600 s.
5. Storage: create private buckets `receipts`, `tutor-documents`, `certificates`; public bucket `avatars` only.
6. Give the agent the **project refs** (not keys). Install Supabase CLI (npm `supabase` as dev dependency; no Docker needed for `db push`).

## Agent steps
1. Branch `upgrade/T02`. Run `supabase init` if `supabase/config.toml` is missing; commit it without secrets.
2. Write `docs/SUPABASE_SETUP.md`: exact click-path for each human step above, and the `supabase link` + `supabase db push` commands.
3. Add storage policies migration `018_storage_buckets.sql`: buckets as above; `storage.objects` policies: owner can INSERT
   under `<auth.uid()>/…` in `receipts`/`tutor-documents`, SELECT only own folder; admins (via `private.is_admin()`) read all;
   no public listing. Wrap bucket creation in `ON CONFLICT DO NOTHING`.
4. Add `docs/SCHEMA_DIFF.md`: after the owner runs `supabase db dump --linked --schema public -f live.sql` on the CURRENT
   production, compare with a fresh replay (`pg_dump` of the CI database) and list differences. Do not "fix" prod; list them.
5. Add `supabase/README.md` with the staging → prod promotion order and the rule "migrations are forward-only".
6. After the owner pushes migrations to **staging only**: run Supabase advisors (security + performance) via the Supabase
   dashboard or MCP, and write the findings to `docs/ADVISORS_STAGING.md`. Fix any lint about RLS, mutable search_path,
   exposed SECURITY DEFINER functions, missing FK indexes in a new migration `019_advisor_fixes.sql`.

## Verify
`supabase db push --dry-run` against staging lists 016 (and 018) but NOT 017; advisors report has no ERROR-level security items.
