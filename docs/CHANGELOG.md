# Changelog

## 2026-12-03 — A01 design foundation: Teach Blue, Alexandria, Phosphor, real PWA assets

- Switched `apps/web-v2` to the leader's Teach Blue design system. `DESIGN.md` replaced (ADR 010
  supersedes ADR 004); the indigo original stays in `docs/upgrade-pack/conflicting-originals/`.
- `tokens.css` rewritten with the same variable names and new values: `#2563EB` accent, slate ink,
  `#F8FAFC` canvas, 10/14/20/36 radii, new elevation/CTA/sheet shadows. Removed the indigo radial
  page glows; `--app-bg` is now a flat canvas.
- Typography: self-hosted **Alexandria** (variable, Arabic + Latin + Latin-ext) in `public/fonts`,
  `@font-face` in `src/styles/fonts.css`; IBM Plex Sans Arabic kept as fallback. Arabic body 17px/1.65.
- Icons: **Phosphor** replaces Lucide in all 8 files that used it; `lucide-react` uninstalled.
- Brand: leader's logo kit copied to `public/brand/`; header now uses the horizontal logo instead of
  the `GraduationCap` glyph.
- Controls: primary button is a 54/48px pill with `shadow-cta` and `active:scale-[0.98]`; inputs are
  52px pills with a 16px font size (no mobile zoom). Call sites unchanged.
- PWA: real `icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon`, `favicon.ico`,
  `favicon-16/32`, a 1200×630 `og-image.png`, full manifest (standalone, `lang ar`, `dir rtl`,
  `theme_color #2563EB`) and `theme-color`/OG/Twitter meta in `index.html`.
- Language: default is now stored choice → browser `fr`/`en` → **Arabic**, both in the pre-paint
  inline script and in the i18n provider, so direction never flashes wrong.
- Docs: ADR 010 added; ADR 004 marked superseded; ADR 008 accepted in principle; ADR 009 amended;
  `docs/A00-decisions.md` rows 11–13 answered; `docs/upgrade-pack/README.md` and `docs/KNOWN_GAPS.md`
  updated. Screenshots at 375/768/1280/1536 saved in `docs/screenshots/`.
- No SQL applied, no `.env` read, no commit/push/deploy.

## 2026-12-03 — Upgrade pack v2 integrated as a gated track

- Added `tasks/`, `scripts/`, `shared-backend/`, `supabase/tests/`, `design-reference/`,
  `docs/LEADER_ALIGNMENT.md`, `docs/UPGRADE_PLAN.md`, `docs/adr/005`–`008`, migrations `016`/`017`
  and an adapted `.github/workflows/ci.yml` from `teach-me-upgrade-pack-v2.zip`.
- Recorded every deliberate non-adoption in `docs/upgrade-pack/README.md`; originals are preserved in
  `docs/upgrade-pack/conflicting-originals/`.
- Kept `DESIGN.md`, `tokens.css` and ADR 004 (indigo/violet), kept `apps/api` active (ADR 003), kept
  applied migration 005 untouched, and left ADR 008 as proposed-default pending A00.
- Disabled the pack's CI DB job because it depends on the patched 005 that was not adopted.
- Added `docs/A00-decisions.md` with the 10 pack questions plus 3 integration conflicts.
- Added `docs/adr/009-upgrade-pack-adoption.md`; updated `CLAUDE.md` and `docs/KNOWN_GAPS.md`.
- Completed agent-safe T00 steps: `docs/T00-preflight-report.md` (secret files ignored, no tracked
  `.env`) and `docs/T00-session-bleed-test.md` (owner-run staging test). Key rotation and the test
  remain human actions.
- No SQL applied, no `.env` read, no commit/push/deploy.

## 2026-11-30 — External GitHub v1.1 analysis

- Added `docs/GITHUB_V11_ANALYSIS.md` after cloning and auditing
  `mahdimerabti/teach-me-version-1.1`.
- Confirmed the GitHub repo is a different lineage from the local monorepo: `main` is a 5-file stub,
  while the real v1.1 SPA is on the `v1.1` branch at `8650a65`.
- Documented four release blockers in that repo: public tutor PII, live-room self-join, Android
  WebView OAuth token leakage and a mock/incomplete Chargily payment flow.
- Added the analysis to `CLAUDE.md` and `docs/HANDOFF.md` read order.

## 2026-11-30 — Claude handoff package

- Added `CLAUDE.md` at repo root with operating rules and read order.
- Added `docs/HANDOFF.md`, `docs/ARCHITECTURE.md`, `docs/BUILD_AND_VERIFY.md`,
  `docs/KNOWN_GAPS.md`, `docs/REVIEW_QUESTIONS.md` and `docs/CLAUDE_REVIEW_PROMPT.md`.
- Added `tools/export-claude-handoff.ps1` to generate a sanitized folder + zip for external review.
- Added `docs/CODE_MAP.md` with a file-by-file tour of v2, the API, migrations and data model.
- Expanded `docs/KNOWN_GAPS.md` and `docs/REVIEW_QUESTIONS.md` with verified blockers found by a
  read-only review: missing `/api/v2` routes, unsafe demo-mode default, Supabase client/RLS mismatch,
  broken password reset, super-admin permission conflict, client-controlled booking price,
  unprotected `logs`, weak payment verification and incomplete refunds.
- Marked the `SPEC.md` v2 API and data-model sections as target design, not implemented.
- Restored PWA theme color, manifest colors and icon to the v1 indigo/violet palette; bumped the
  service worker cache from `teachme-v2-1` to `teachme-v2-2`.
- Updated root `README.md` to include `apps/web-v2` and the handoff entry points.
- Re-verified: v2 typecheck, 7 tests and build; API build; v1 build.

## 2026-11-27 — v2 foundation and API hardening

- Created `apps/web-v2` alongside v1 with Vite 8, React 19, strict TypeScript, Tailwind 4,
  TanStack Query, React Router, React Hook Form, zod, Sonner and Lucide.
- Implemented AR/FR/EN i18n with RTL, theme, validated env, error boundary and PWA assets.
- Implemented shared UI primitives with loading/empty/error/success states and a style guide.
- Implemented tutor discovery with URL filters, skeleton/empty/error states and tutor profiles
  with verification criteria and specific reviews.
- Restored the original v1 indigo/violet palette after user feedback, with translucent header
  and footer and the original soft gradient background.
- Hardened the API additively:
  - no raw password-reset token in responses
  - global `ThrottlerGuard`
  - admin permissions fail closed
  - payment amount checked against booking price
  - checkout moved to an atomic/idempotent RPC with seat locking
  - refund columns and `refunded` enum value added
  - admin search sanitized
  - impersonation fails closed
  - certificate HTML escaped and real student name used
  - wishlist/chat DTO validation added
- Added ADRs 001–004 and updated `docs/SPEC.md`.
- Verified builds, typecheck, 7 v2 tests and Lighthouse 100/100/100 on implemented routes.
