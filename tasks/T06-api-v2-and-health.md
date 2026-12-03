> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T06 — `/api/v2` reads, health, errors

1. `main.ts` currently uses `setGlobalPrefix('api/v1')`; change to `app.setGlobalPrefix('api')`, `app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })`. Prove every existing v1 route path is unchanged
   (`/api/v1/...`) with a route-listing test before and after.
2. v2 controllers (`version: '2'`): `GET /api/v2/health` (liveness), `/api/v2/ready` (checks DB with a trivial query, < 300 ms), `GET /api/v2/tutors` (cursor pagination `?limit=&cursor=`,
   filters `subject, language, maxPrice, online`, sort `rating|price|newest`), `GET /api/v2/tutors/:id`, `GET /api/v2/tutors/:id/reviews`. Response shapes exactly as
   `apps/web-v2/src/features/tutors/api.ts` expects; update that mapper only if the shape is wrong, and say so in the report.
3. Only verified tutors and published courses are public; hidden reviews excluded; never return emails or phone numbers.
4. Cache: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` on public list/detail.
5. OpenAPI: add `@nestjs/swagger` generating `docs/openapi.json` at build; web-v2 types generated from it (no hand-written duplicate types).

## Verify
`curl` the five endpoints on staging (paste status + first 300 bytes); v1 route-listing test unchanged; contract test in web-v2 against a recorded fixture.
