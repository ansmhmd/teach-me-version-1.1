# DESIGN.md — Teach Me (web) · aligned with the leader's v1.1 app

> **Adopted 2026-12-03** by `docs/adr/010-teach-blue-palette.md` (supersedes ADR 004). The indigo/violet
> original is preserved at `docs/upgrade-pack/conflicting-originals/DESIGN.md`.
>
> Agents: this file REPLACES the earlier indigo/violet DESIGN.md. Follow it for ALL UI in `apps/web-v2`.
> Source of truth for the look: the leader's repo `mahdimerabti/teach-me-version-1.1` branch `v1.1`
> (`design/02-design-system.md`, `src/index.css`, `src/components/AuthScreen.tsx`) and the screenshots in `design-reference/`.
> The web app and the Android app must read as ONE product. When in doubt, match the app.

## 1. Identity
White + Teach Blue ed-tech system: calm, trustworthy, rounded, mobile-native, Arabic-first. Personality: **clear, friendly, credible**.
Hard bans (the leader removed them on purpose): purple/indigo gradients, floating blobs, glow for decoration, recolored/stretched/shadowed logos.

## 2. Tokens
Implemented in `apps/web-v2/src/styles/tokens.css` (same variable names as before, new values). Summary:
Teach Blue `#2563EB` · hover `#1D4ED8` · sky `#BFD3FF` (on blue only) · tint `#EFF6FF` · ink `#0F172A` · secondary `#475569` · muted `#64748B` ·
canvas `#F8FAFC` · auth ground `#F5F8FF` · card `#FFFFFF` · border `#E2E8F0` · live/success `#059669/#ECFDF5` · warn `#D97706/#FFFBEB` (text uses `#92400E`) · danger `#DC2626/#FEF2F2`.
Radius: 10 / 14 / 20 / sheet 36 / pill. Space: 4-pt grid. Controls: inputs 52px, primary buttons 54px (auth), 44px minimum everywhere else.

## 3. Typography
Shipped app font: **Alexandria** (variable, self-hosted: `design-reference/fonts`). The leader's docs say IBM Plex Sans Arabic + Plus Jakarta Sans but the code ships Alexandria.
**Default for this project: Alexandria** (pixel match with the app). Decision A00-3 may switch to Plex/Jakarta; if so change only `--font-sans`.
Scale: labels ≥ 12px (never 9–11px), body 14–15px (Arabic line-height 1.65), inputs 16px (stops mobile zoom), h1 26–28px weight 800.
Digits: Latin digits in Arabic (`ar-DZ-u-nu-latn`). Prices/times/phones in `<bdi dir="ltr">` + `tabular-nums`: `1 500 DA`, `09:00 – 12:00` never invert in RTL.

## 4. Icons and logo
Phosphor Icons (`@phosphor-icons/react`): nav inactive `regular` 22 `#64748B`, active `fill` 22 `#2563EB`; feature cards `duotone`; actions/back `bold` 18–20, directional icons mirror in RTL.
Logo files are used verbatim from `design-reference/brand/` (copy to `apps/web-v2/public/brand/`): stacked-reversed on blue splash/hero, horizontal on light headers (min width 100–120px), symbol min 24px.

## 5. Language and direction
AR (RTL), EN, FR. Language switcher everywhere it appears is the AR · EN · FR segmented pill. Default language: stored choice → browser language if fr/en → **ar**.
`<html lang dir>` is set BEFORE first paint (inline script in `index.html`), never `lang="ar" dir="ltr"`. Logical CSS only (`ms-/me-/ps-/pe-/start/end`); no `left/right/ml/mr/pl/pr` in new code.
Standard Arabic terms: tutor = **أستاذ / الأساتذة**; live session = **الحصة المباشرة**. No English strings in Arabic/French UI; no silent English fallback in French.

## 6. Layout (web adaptation of a mobile-first app)
- `<768px`: identical to the app: edge-to-edge, bottom navigation (frosted white `bg-white/95 backdrop-blur-md border-t`, safe-area padding), sheets.
- `768–1023px`: centered content max 720px, bottom nav stays.
- `≥1024px` (the web-only part): **auth screens stay exactly the app's framed 430px phone card** (identity); the logged-in app uses a top navigation bar + centered content (max 1120px)
  with the same cards, radii, colors and icons; lists become 2–3 column grids; bottom nav becomes the top bar. No new visual language on desktop.
- Always `min-h-dvh`, `viewport-fit=cover`, pinch-zoom allowed (no `user-scalable=no`).

## 7. Components (all states: default, hover [only `(hover:hover)`], focus-visible 2px blue/offset 2, active, disabled, loading, error)
Primary button: pill, 54px (auth) / 44–48px (app), blue, `active:scale-[0.98]`, shadow-cta, `transition-transform duration-150`, never `transition-all`.
Input: pill, 52px, `px-5`, border 1.5px `slate-300/70`, bg `white/85`, 16px, visible `<label for>`, `autocomplete`, `name`, helper/error text under it.
Role toggle (Student / Tutor): pill track `#F5F8FF/90`, border `slate-300/60`, padding 4, two 40px segments, active = blue fill + white text.
Cards: radius 20, white, 1px border, `shadow-sm`; one primary action each; no nested interactive elements (the v1.1 nested-button bug is not to be copied).
Banners: success emerald-50/200/900, error red-50/200/800, warning amber; `role="status"`/`role="alert"`; icon `fill` 18.
Bottom sheet: radius-top 36, handle 40×4, glass background (section 8). Skeletons are content-shaped; empty states have one CTA.
Motion: 150ms press, 200ms enter; transform/opacity only; `prefers-reduced-motion` disables it.

## 8. Auth screens (NORMATIVE: these represent the brand; match `design-reference/login/*.png` at 390×844 in AR, EN and FR)
Shared frame: ground `#F5F8FF`; on `≥640px` the content is a centered 430px card (min-height 780, radius 36, 1px border, `shadow-lg`).
**Welcome** (first screen): top 56% is `.auth-wave` (blue gradient, elliptical bottom edge, soft sky orb); glass language switcher top-end (156×34, sliding white thumb, `dir="ltr"`);
stacked reversed logo 164px centered; glass sheet overlaps the hero by 32px: handle, h1 26/800 centered "Welcome to Teach Me / مرحبا بك في علمني / Bienvenue sur Teach Me",
CTA "Get Started / ابدأ الآن / Commencer" (54px pill) → Register; line "Have an account? **Sign In**" → Login.
**Login / Register / Forgot**: header 152px — back button (36px glass circle, chevron mirrored in RTL) + centered pill containing the horizontal logo (white/90, blur, h-6); `.auth-top-curve` + `.auth-orb` behind;
glass sheet: handle, h1 28/800 start-aligned (Sign In / Sign Up / Reset Password), role toggle (hidden on Forgot), form (Register adds Full name), email (`dir="ltr"`), password with the animated eye
(44px target, `aria-label`, `pe-[52px]` so it never overlaps the dots in RTL), Login row: "Remember me" switch + "Forgot password?", banners, submit 54px, **Continue with Google** (Login only, official 4-color G, 52px),
footer line toggling Sign Up / Sign In. Browser/OS back: Forgot→Login→Welcome (history-aware). `SetPasswordModal` opens on the recovery link.
Behaviour fixes required on web (the app has these bugs; do NOT copy them): never trim passwords; role comes from the server profile only (no `localStorage`/`user_metadata` fallback);
no hard-coded production URL/key fallbacks (missing env = clear startup error); OAuth is PKCE code flow only; client lockout is UX only (server rate limits + CAPTCHA are the real control);
labels/ids/ARIA on every control; one `<h1>` per screen; zero console errors.

## 9. Voice
Plain, respectful, specific. Buttons are verbs. Amounts include the unit and are shown before payment. No promises we cannot show; no invented ratings or counts.
