# T00 — Preflight: secrets, keys, backup, session-bleed check  (HUMAN + agent)

Why: F10 and the key naming question decide whether production already runs without RLS. Do this before any change.

## Human steps (agent: print this list, then wait)
1. `git status`; commit everything on a branch `backup/pre-upgrade`; confirm `.env*` and `supabase/.temp` are git-ignored.
2. In a normal terminal (NOT in the agent chat) run `node scripts/check-supabase-keys.mjs`. It never prints a key.
   - If it reports a service-role key in an `ANON`/`VITE_*` variable → treat that key as leaked: rotate it in the
     Supabase dashboard (Settings → API) and update Vercel/hosting env vars. Rerun until exit code 0.
3. If any key was ever committed, pasted in a screenshot, or shared: rotate it anyway.
4. Create the GitHub repo secrets later (T10); do not paste them anywhere in this chat.

## Agent steps
1. Create branch `upgrade/T00`. Add `.gitignore` lines for `.env`, `.env.*` (keep `!.env.example`), `supabase/.temp`, `*.log`.
2. Run `git ls-files | grep -Ei '(^|/)\.env($|\.)|\.pem$|service[_-]?role'` — report any tracked secret files (names only).
3. Write `docs/T00-session-bleed-test.md`: a 10-line manual test the owner runs against a *staging* API: log in as user A, then
   user B, then call `GET /api/v1/bookings` (or `/auth/me`) with A's token. Expected: only A's data. If B's/other data
   appears, F10 is confirmed in production and T03 becomes urgent.
4. Add `scripts/check-supabase-keys.mjs` usage to `CLAUDE.md` "Before you start".

## Verify
`git ls-files | grep -Ei '\.env$'` prints nothing; `node scripts/check-supabase-keys.mjs` exit code 0 (owner runs it).
