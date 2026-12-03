# ADR 001 — Build a parallel v2 web app, keep v1 intact

Date: 2026-11-27
Status: Accepted

## Context

The existing `apps/web` app has working features (auth, booking, payments, chat, Q&A, certificates,
referrals, admin) and a deployed data model, but it carries inherited structure, unverified UI states
and unmet market-readiness requirements. The user asked for a ground-up remaster that is competitive
and reliable, without losing what already works.

## Options

1. **Remaster in place** — rewrite components in `apps/web`. Lowest duplication, but every change can
   regress a working flow and there is no clean before/after comparison.
2. **Parallel `apps/web-v2`** — new app in the same monorepo; v1 stays runnable until v2 passes
   verification. Duplicated configuration short-term, but zero regression risk and a clean design
   system from the first token.
3. **Delete and rewrite** — cleanest tree, highest risk: loses working features, SQL migrations and
   demo behaviour that are hard to reconstruct.

## Decision

Option 2. Create `apps/web-v2` with its own entry point, design tokens, routing and feature folders.
The existing NestJS API is extended **additively** (new routes and tables only) so v1 keeps working.
v1 is removed only after v2 passes build, typecheck, tests and visual verification on the critical
flows, and the user explicitly approves the cutover.

## Consequences

- v1 and v2 can be run side by side on different ports; compare before cutover.
- Shared contracts (types, zod schemas) are duplicated initially and consolidated later.
- Every new API change must be backward compatible with v1.
- Clear migration checklist is required before decommissioning v1.
