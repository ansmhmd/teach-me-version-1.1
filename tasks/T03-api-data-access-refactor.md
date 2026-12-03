> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T03 — API data access refactor (ADR 005), then apply 017

## Steps
1. Branch `upgrade/T03`. Read `apps/api/src/config/supabase.ts` and every `*.service.ts`.
2. Config: export `getSupabaseAdmin()` (service role, `auth:{persistSession:false,autoRefreshToken:false}`) and
   `createAnonClient()` returning a NEW anon client each call with the same auth options. Delete the module-level shared client.
   Env names: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (accept legacy `SUPABASE_SERVICE_KEY` with a startup warning).
   Startup validation: crash with a clear message if any is missing or if the "anon" key decodes to role `service_role`.
3. `AuthGuard`: verify the token with `createAnonClient().auth.getUser(token)`, load the profile with the admin client, attach `{id, role, adminPermissions}`.
4. Replace every `supabase.from(...)` data call in services with the admin client, keeping the existing ownership checks, and ADD
   an ownership check wherever a service takes an id from the client (bookings, payments, cart items, certificates, questions, chat,
   resources, wishlists). Auth service: `signUp`/`signInWithPassword`/`signInWithIdToken` use `createAnonClient()`.
5. `Logger` writes to stdout JSON (Vercel collects it); remove writes to the `logs` table (017 will lock it).
6. `grep -rn "supabase\." apps/api/src` must show no shared-client data access.
7. `apps/web` (v1): `grep -rn "supabase.from" apps/web/src` — if any insert/update/delete exists, move it behind an API route
   first. Report the list even if empty.
8. Add API integration tests (Jest + supertest, Supabase client mocked at the config boundary): guard rejects bad token, user A cannot read
   user B's booking/payment/cart item, non-admin gets 403 on admin routes.

## Human gate: apply 017
After the branch is deployed to **staging** and the staging smoke test passes (register, login, add to cart, checkout, view bookings, edit profile,
tutor edits own bio): owner runs `supabase db push` for 017 on staging, repeats the smoke test, then repeats for production with a backup taken first.

## Verify
`cd apps/api && npm run build && npm test` green; paste the grep from step 6/7; staging smoke test result written to `docs/T03-smoke.md`.
