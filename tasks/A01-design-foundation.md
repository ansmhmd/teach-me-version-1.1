# A01 — Design foundation: Teach Blue, brand, fonts, icons

Read `DESIGN.md` (already replaced by this pack). Work in `apps/web-v2` on branch `upgrade/A01`.

1. Copy `design-reference/brand/*` → `apps/web-v2/public/brand/` and `design-reference/fonts/*` → `apps/web-v2/public/fonts/` (keep file names; `fonts.css` goes to `src/styles/`). Favicons/`index.html` links per `design-reference/brand`. Create a real `manifest.webmanifest` with the symbol icons (192/512 PNG made from the symbol SVG, not stretched).
2. `src/styles/tokens.css` is provided by the pack. Import it once; delete the old indigo ramp, `--app-bg` radial glows and any `#4f46e5/#6366f1/#8b5cf6/violet/indigo` literal (`grep -rniE "4f46e5|6366f1|8b5cf6|violet|indigo" apps/web-v2/src` must be empty).
3. Tailwind 4 `@theme`: map `--font-sans` to Alexandria (or the A00 choice), colors to the tokens, radii to 10/14/20/36. Replace Lucide with Phosphor where the app uses Phosphor (`npm i @phosphor-icons/react`); keep Lucide only where no Phosphor equivalent exists.
4. `index.html`: inline pre-paint script sets `lang` and `dir` from stored language → browser language (fr/en) → `ar`; viewport `width=device-width, initial-scale=1, viewport-fit=cover` (no zoom lock); theme-color `#2563EB`; real `og:image` (add a 1200×630 PNG built from the brand kit).
5. Shared primitives in `src/shared/ui/`: `Button` (pill, 54/48/44), `Input` (pill 52, label, helper, error, `dir` prop), `RoleToggle`, `LangSwitcher` (AR·EN·FR, glass + plain variants), `Banner`, `Sheet`, `PasswordField` (animated eye, 44px target), `Card`, `BottomNav`, `TopNav`. Each has Vitest + a11y assertions (name, role, focus ring, 44px hit area).
6. Bidi helpers: `<Ltr>` (bdi dir=ltr + tabular-nums), `formatDZD`, `formatTime`, `formatDate` via `Intl` for `ar-DZ-u-nu-latn`, `fr-DZ`, `en-GB`.
7. Ban physical direction utilities in new code with an ESLint rule/grep test (`\b(ml|mr|pl|pr|left|right)-` in `src/`, allowing known exceptions listed in the test).

## Verify
`npm run typecheck && npm test && npm run build && node ../../scripts/check-bundle-size.mjs dist 200`; screenshot of a primitives page (`/__ui`, dev only) in AR and EN at 390 px; the grep in step 2 prints nothing.
