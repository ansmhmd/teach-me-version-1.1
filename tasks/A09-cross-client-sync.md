# A09 — Prove the web and the app behave as one product

1. Scenario matrix (Playwright for web + manual checklist for the Android app, same Supabase staging): same account on both: login, language, profile edit, follow, book (credits drop on both), chat message appears on both within 2 s, notification read on one clears the badge on the other, live session started on web can be joined from Android and vice versa, password reset link opens the right client.
2. Contract tests: for every RPC/view in `docs/CONTRACT.md` a test calls it as anon, student, tutor and admin and asserts allowed/denied (generated from the contract table); runs in CI against the staging dump.
3. Visual consistency review: side-by-side screenshots web vs app for welcome, login, register, forgot, home, tutor profile, booking, packages, chat, live room, tutor dashboard, admin overview at 390×844 in AR, EN, FR. Differences are listed with severity; owner + leader sign off.
4. Android app change list for the leader (do not implement here): PKCE-only OAuth with Custom Tab and verified HTTPS App Link + `assetlinks.json`, never load tokens into WebView URLs, explicit tutor columns instead of `select('*')`, review RPC, remove hard-coded production URL/key fallbacks, remove localStorage role fallback, fix password trim mismatch, default `lang/dir` pre-paint, 12px minimum text, labels/ARIA.
5. Release coordination doc: order = S01 → web staging → app update → S02 → web production → app store release.

## Verify
Scenario matrix filled with pass/fail and evidence links; contract test run green in CI; sign-off lines for owner and leader in `tasks/RELEASE.md`.
