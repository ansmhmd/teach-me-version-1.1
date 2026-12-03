# A02 — Login pages: match the leader's design exactly (priority task)

These screens represent the brand. Targets: `design-reference/login/auth-glass-welcome-390x844.png` (welcome), `auth-signin-ar-390x844.png` and `preview-ar.png` / `preview-glass-ar.png` (sign-in), spec in `DESIGN.md` section 8.
Reference implementation to READ (not copy): the leader's `src/components/AuthScreen.tsx` and `SetPasswordModal.tsx`, CSS classes in `src/index.css` (`.tm-auth-*`) which the pack already translated into `tokens.css`.

## Build
Routes (React Router): `/welcome`, `/login`, `/register`, `/forgot`, `/reset-password`, `/auth/callback`. `/` redirects guests to `/welcome` (or straight to `/login` when a `?banner=` or stored `tm_seen_welcome` exists).
1. **Welcome**: hero wave, glass `LangSwitcher`, stacked reversed logo (164px), glass sheet with handle, h1, "Get Started" → `/register`, "Have an account? Sign In" → `/login`.
2. **Login / Register / Forgot** share `AuthShell` (header 152px: back button + logo pill; `auth-top-curve` + `auth-orb`; glass sheet). Fields, order, labels, placeholders and copy exactly as in DESIGN.md §8; copy strings AR/EN/FR taken from the leader's `t(en, ar, fr)` calls (re-typed into our i18n files, French included — his French falls back to English in places, fix those).
3. Register: full name + email + password (≥ 8 chars, letters and numbers, ≤ 128), role toggle Student/Tutor. Tutor → after email confirmation continue to tutor onboarding (A08). Sign-up passes `options.data = { full_name, role }` and `emailRedirectTo` = web origin `/auth/callback`.
4. Google: `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: origin + '/auth/callback' } })`, PKCE, then `exchangeCodeForSession`; callback route strips `code`/hash from the URL (`history.replaceState`) and reports failure (never ignores it).
5. Forgot: `resetPasswordForEmail(email, { redirectTo: origin + '/reset-password' })` with the same generic success message whether or not the email exists. `/reset-password` shows `SetPasswordModal` equivalent (new password + confirm, same strength rule).
6. Session: ONE `onAuthStateChange` subscription in a provider; role comes from `profiles.role` (and `tutors.status` for tutors) read after the session is ready; no `localStorage` role/email, no `user_metadata.role` fallback, no `Promise.race` timeouts that drop valid sessions; show a skeleton, then fail with a retry.
7. Passwords are never trimmed; error messages never reveal whether an email exists; show Supabase's rate-limit error as a friendly wait message; keep the 5-attempt UX lockout only as a UI hint. Add Cloudflare Turnstile slot behind a flag (`VITE_TURNSTILE_SITE_KEY`) for register/forgot.
8. Back behaviour: Forgot→Login→Welcome with browser back and swipe-back; focus moves to the new `<h1>` on each step; `aria-live` for banners.

## Tests (Playwright, 390×844 + 1280×800, AR/EN/FR)
- Geometry assertions: welcome hero height ≈ 56% of the frame; primary button 54px, inputs 52px, eye button ≥ 44×44, sheet top radius 36, language pill 156×34; no horizontal scroll; password dots never overlap the eye in RTL (bounding boxes).
- Visual: screenshots saved to `design/after-web/auth-*.png`; the agent compares them to `design-reference/login/*` and lists any visible difference in the report (do not hide differences; do not fake the reference).
- Flows against **staging**: register (email confirm), login, wrong password, forgot → reset, Google (mock in CI, manual on staging), role toggle persists to the right dashboard, language switch persists and flips `dir` before paint.
- a11y: axe 0 serious/critical on all five screens; every input has a label, id, name, autocomplete; one h1; zero console errors.

## Verify
Paste the Playwright summary, the geometry table, and the three AR/EN/FR welcome + login screenshots. Owner and leader review the screenshots side by side with the app before A03.
