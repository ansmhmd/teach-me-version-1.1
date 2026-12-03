# ADR 008 — One shared Supabase backend: the leader's v1.1 schema

Status: accepted in principle 2026-12-03 (owner decision; staging + schema application remain human gates)

## Context
The leader's Android app (Capacitor wrapper of his SPA) is built on Supabase RPCs and Edge Functions with a credits model. The web must match and interoperate with it.
Our earlier plan assumed a separate NestJS API and a separate schema (001–017). Two backends would split users, credits and rules.

## Decision
1. The web talks to the **same Supabase project/schema** as the app, through supabase-js, with the same RPCs.
2. ADR 005's principle stays: end users never write money, credits, bookings, rooms, verification or roles directly. Writers are SECURITY DEFINER RPCs (authorize with `auth.uid()` inside) and Edge Functions (service role, signature-verified webhooks).
3. ADR 006 changes: Vercel hosts **only the web** (`apps/web-v2`); there is no API project. Supabase has staging + production. Edge Functions deploy with the Supabase CLI.
4. ADR 007 changes: payments fulfil **credit packages** via a signature-verified Chargily webhook Edge Function that calls `purchase_package` with the service role, idempotent on the provider event id.
5. `apps/api` and migrations 001–017 are frozen legacy (not deleted).
6. Schema changes are additive migrations in the **leader's** repo, reviewed by the leader, applied staging → production; the web repo carries a `docs/CONTRACT.md` and generated types, never its own copy of the schema.

## Consequences
+ one truth for users/credits; web and app cannot drift. + less infrastructure to run and secure.
− every server rule must be expressed in SQL/Edge Functions (needs RLS/RPC tests in CI); − web depends on the leader's release discipline; − S02 and the RPC rewrites need a coordinated app + web release.
Rollback: Option B (keep NestJS) remains possible only by also migrating the app's users and credits; not recommended.
