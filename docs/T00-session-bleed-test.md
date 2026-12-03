# T00 — Session-bleed test (manual, staging only)

Why: finding F10 in `docs/UPGRADE_PLAN.md` says the API shares one Supabase client object across
requests and also uses it for sign-in. If that is true in production, a request can run as the last
user who signed in. This test proves or disproves it. Run it against **staging**, never production.

## Preconditions

- A staging API URL (`API`) and two confirmed test accounts: A and B.
- Do not paste tokens, keys or `.env` contents into the agent chat or into this repo.
- Use a normal terminal; keep outputs private.

## Test (10 steps)

1. Sign in as **A**; save A's access token as `TOKEN_A`.
2. Call `GET $API/api/v1/auth/me` with `Authorization: Bearer $TOKEN_A`. Note the returned user id (`ID_A`).
3. Sign in as **B** in a different client/session; save `TOKEN_B`.
4. Call `GET $API/api/v1/auth/me` with `Authorization: Bearer $TOKEN_B`. Confirm `ID_B` (and `ID_B != ID_A`).
5. Wait 5 seconds, then call `GET $API/api/v1/bookings` with `Authorization: Bearer $TOKEN_A`.
6. Expected: only bookings belonging to `ID_A` (or an empty list). Any booking, email, id or count belonging to B is a **FAIL**.
7. Repeat step 5 three times, interleaving one call with `TOKEN_B` between them.
8. Repeat with `/api/v1/cart` and `/api/v1/payments` if those routes exist on staging.
9. If any response belongs to the wrong user, stop and mark F10 **confirmed**. Do not continue to other tasks.
10. Record: date, environment, route, expected owner, actual owner (ids only), pass/fail. No tokens.

## Result template

| Date | Env | Route | Expected owner | Actual owner | Verdict |
| --- | --- | --- | --- | --- | --- |
| — | staging | `/api/v1/bookings` | `ID_A` | — | — |

## If it fails

Do not "fix" by editing tests. Record the evidence and escalate: T03 (API data-access refactor) becomes
the next task, and migration 017 must not be applied until the API uses the service-role client after
authorization plus a throw-away anon client for sign-in (ADR 005).
