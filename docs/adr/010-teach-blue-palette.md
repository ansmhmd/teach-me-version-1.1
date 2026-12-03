# ADR 010 — Adopt the Teach Blue design system (web aligned with the Android app)

Status: accepted · Date: 2026-12-03 · Supersedes: ADR 004 · Amends: ADR 009 item 3

## Context

ADR 004 restored the v1 indigo/violet palette on 2026-11-27. The upgrade pack v2 (rev 2) ships a
different, complete design system taken from the leader's Android app (`design/02-design-system.md`,
`src/index.css`, `src/components/AuthScreen.tsx`): white + Teach Blue (`#2563EB`), Alexandria type,
10/14/20/36 radii, pill controls, and the leader's own logo kit and auth composition.

The owner reviewed both options and chose to **switch the web to Teach Blue** so the web and the
Android app read as one product. The pack's design files were therefore no longer a palette conflict
to park; they became the target.

What the switch does **not** change: layout structure, routing, data layer, accessibility rules,
v1 (`apps/web`) which stays on its own styles, or any applied database migration.

## Decision

1. `DESIGN.md` is replaced by the pack's Teach Blue contract; the indigo original is preserved at
   `docs/upgrade-pack/conflicting-originals/DESIGN.md`.
2. `apps/web-v2/src/styles/tokens.css` keeps the **same variable names** (`--accent`, `--surface`,
   `--text-muted`, `--elev-*`, `--glass-*`) and takes the Teach Blue values. Components did not need
   a token rename; two obsolete indigo helpers (`--radius-md` values, radial page glows) were updated.
3. Typography moves from Plus Jakarta Sans + IBM Plex Sans Arabic to self-hosted **Alexandria**
   (variable, `100 900`, Arabic + Latin + Latin-ext subsets, `font-display: swap`). Files live in
   `apps/web-v2/public/fonts/`, `@font-face` rules in `apps/web-v2/src/styles/fonts.css`.
   IBM Plex Sans Arabic stays as the first fallback. Arabic body size is 17px / 1.65.
4. Icons move from Lucide to **Phosphor** (`@phosphor-icons/react`). The offer/status icons use
   `weight="fill"` or `"bold"` where the pack calls for emphasis; `lucide-react` is removed.
5. The logo is used verbatim from the brand kit (`public/brand/`): horizontal on light headers,
   horizontal-white on blue surfaces. No recolour, stretch or drop shadow.
6. Controls follow the pack: primary pill 54px (auth) / 48px (app), inputs 52px pill, radius tokens
   10/14/20/36. `Button` and `Input` were updated; call sites keep their existing API.
7. PWA: real `192/512` PNG icons, a maskable 512 icon, `apple-touch-icon`, `favicon.ico`, a
   `1200×630` OG image, and a manifest with `theme_color #2563EB`, `background_color #F8FAFC`,
   `display standalone`, `lang ar`, `dir rtl`. Theme colour in `index.html` is `#2563EB`.
8. Language default follows the pack: stored choice → browser `fr`/`en` → **Arabic**. The pre-paint
   inline script and the i18n provider use the same rule so there is no flash of the wrong direction.
9. Yellow/amber is never used as text on white (`--warning-text #92400E` exists for that case).
   `--text-subtle #64748B` is the lightest text allowed on white (4.76:1).

## Alternatives rejected

- **Keep indigo/violet** (ADR 004): rejected by the owner; the web would keep drifting from the app.
- **Hybrid**: app palette with our typography/icons: rejected; it produces a third visual language and
  the pack's icon/typography rules are what make the screens match.
- **Copy the app's auth screens blindly**: rejected — the app has known bugs (nested buttons, role from
  `localStorage`/`user_metadata`, OAuth implicit flow) that `DESIGN.md` §8 explicitly forbids copying.

## Consequences

Positive: one product identity across Android and web; a real design contract instead of ad-hoc
values; self-hosted fonts (no Google Fonts request, no CLS from a late font swap on repeat visits);
proper installable PWA icons; RTL and Arabic typography are first-class.

Negative: any UI written against indigo accents must be re-checked (screenshots at 375/768/1280/1536
recorded in `docs/screenshots/`); font payload adds ~2 woff2 files to the first visit (cached after);
Phosphor icons are visually heavier than Lucide at the same size, so sizes were reviewed by hand.

Rollback: restore `DESIGN.md` and `tokens.css` from `docs/upgrade-pack/conflicting-originals/`,
re-add `lucide-react`, restore the previous `index.html`/manifest. No data or API change is involved.

## Verification

- `apps/web-v2`: `npm run typecheck`, `npm test` (7/7), `npm run build` — recorded in the A01 report.
  Entry total 169.0 kB gzip (budget 200 kB); the +9.4 kB over the previous build is Phosphor.
- Playwright: no horizontal overflow at 375/768/1280/1536, Arabic RTL renders with Alexandria, the
  primary CTA is 54px and pill-shaped, `--accent` resolves to `#2563eb`, zero console errors.
- `docs/screenshots/home-{375,768,1280,1536}.png` capture the running build.
