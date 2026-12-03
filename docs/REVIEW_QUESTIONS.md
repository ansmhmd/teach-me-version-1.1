# Review questions for Claude

Answer these before proposing major changes.

## Product and trust

1. Does the v2 trust story actually reduce purchase risk, or is it just better-looking copy?
2. Are the verification criteria specific enough to be audited by a real reviewer?
3. Are reviews tied to specific sessions/outcomes, or are they generic testimonials?
4. Is demo data unmistakably labelled everywhere it appears?
5. Do guarantee/refund pages state who pays, when, and what evidence is required?

## Reliability and correctness

6. Does migration 015 behave correctly under concurrent retries and seat exhaustion?
7. Are there any remaining client-controlled money, role or ownership values?
8. Do all mutated endpoints validate input with a DTO/schema?
9. Are all admin routes deny-by-default when permissions are missing?
10. Are certificate URLs public when they should be private?

## UX and accessibility

11. Can a keyboard-only user complete discovery → profile → booking → payment?
12. Does every interactive control have a visible focus state and accessible name?
13. Is Arabic layout correct for mixed Latin/Arabic strings, numbers, icons and dates?
14. Are loading, empty, error and success states present on every data boundary?
15. Does the app remain readable at 375 px without horizontal scroll?

## Architecture and maintainability

16. Do `shared/` modules accidentally import from `features/`?
17. Is any component doing data fetching outside the Query layer?
18. Are domain rules pure and unit-testable where it matters?
19. Are the docs still aligned with the code after your changes?
20. What is the smallest next vertical slice that produces user-visible value?

## Delivery

21. What CI gate would catch the highest-risk regression first?
22. What must be true before the user should approve v1 cutover?
23. Which secrets must be rotated before any external sharing?

## Blockers found in the handoff review — answer first

24. Will `/api/v2/*` be implemented, or should `apps/web-v2` call the existing `/api/v1` endpoints?
25. Does `SUPABASE_ANON_KEY` contain a real anon key, and do API calls send the caller JWT where RLS
    depends on `auth.uid()`? If not, does the service-role client bypass RLS globally?
26. How will production guarantee `VITE_DEMO_MODE=false`, and what fails the build if demo mode
    reaches a public deploy?
27. What is the intended meaning of `admin_permissions = NULL` after the fail-closed guard change?
28. How are password reset links delivered, given forgot-password never sends or returns a token?
29. What provider event authorizes a refund, and should full refunds restore seats?
30. How will public certificate URLs be replaced with private, authenticated access?
31. Who applies migration 015 and owns its rollback plan?
32. Which CI gate fails on missing v2 routes, migration drift or a broken checkout flow?
