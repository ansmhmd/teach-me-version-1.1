# Phase 2 — Design System & Brand Integration Plan (`Teach Me`)

- **Branch:** `feat/ui-ux-redesign`
- **Brand Kit Source:** `C:\Users\dalto\Desktop\teach me logo\Teach-Me-logo-kit.zip` (`LOGO-GUIDE.txt`)
- **Skills Applied:** `mobile-native`, `a11y-debugging`, `emil-design-eng`, `fontpool-typography` (`fontpool` MCP verified)

---

## 1. Brand Identity & Official Logo Integration (Zero Redrawing)

All logo assets will be copied verbatim from `Teach-Me-logo-kit.zip` into `public/brand/` and `public/` (never stretched, recolored, or given gradients/shadows):

| Surface | Exact File from Brand Kit | Target Path in Project |
| :--- | :--- | :--- |
| Website Favicon | `favicon/favicon.ico`, `favicon/favicon-32.png`, `svg/teach-me-favicon.svg` | `public/favicon.ico`, `public/brand/favicon-32.png`, `public/brand/teach-me-favicon.svg` |
| Login Screen & Light Headers | `svg/teach-me-horizontal.svg` (min-width `120px`) | `public/brand/teach-me-horizontal.svg` |
| Dark / Blue Headers (`#2563EB` / `#0F172A`) | `svg/teach-me-horizontal-reversed.svg` & `svg/teach-me-horizontal-white.svg` | `public/brand/teach-me-horizontal-reversed.svg`, `public/brand/teach-me-horizontal-white.svg` |
| Splash Screen (`#2563EB` ground) | `svg/teach-me-stacked-reversed.svg` | `public/brand/teach-me-stacked-reversed.svg` |
| Compact Symbol (min `24px`) | `svg/teach-me-symbol.svg`, `svg/teach-me-symbol-white.svg` | `public/brand/teach-me-symbol.svg`, `public/brand/teach-me-symbol-white.svg` |

---

## 2. Color Tokens (Eliminating Purple-Indigo AI Gradients)

Replace all generic `indigo → purple → blue` gradients and floating blobs with the official Teach Me palette (`5.2:1` WCAG AA verified):

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--brand-primary` | `#2563EB` (Teach Blue) | Primary CTAs, active tabs, links, focus rings, splash ground |
| `--brand-primary-hover` | `#1D4ED8` | Primary hover/pressed state |
| `--brand-sky` | `#BFD3FF` | Subtle accent on `#2563EB` blue surfaces only |
| `--brand-tint` | `#EFF6FF` | Soft blue icon wells, active pill tints |
| `--ink-primary` | `#0F172A` (Ink Navy) | Headings, primary body text |
| `--ink-secondary` | `#475569` | Secondary labels, metadata |
| `--ink-muted` | `#64748B` | Captions, placeholders (never lighter than `#64748B` on white) |
| `--surface-canvas` | `#F8FAFC` | App background canvas |
| `--surface-card` | `#FFFFFF` | Cards, sheets, modals, headers |
| `--border-subtle` | `#E2E8F0` | `1px` crisp structural borders |
| `--semantic-live` | `#059669` / `#ECFDF5` | Live indicator, verified badges, success |
| `--semantic-warn` | `#D97706` / `#FFFBEB` | Pending review, star ratings |
| `--semantic-danger` | `#DC2626` / `#FEF2F2` | Destructive actions, errors |

---

## 3. Typography (Verified via `fontpool` MCP)

- **Unified Font Stack (all roles — remove `font-cairo` overrides):**
  - Arabic (`dir="rtl"`): `'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif` (self-hosted in `public/fonts/`, verified in `fontpool` catalog).
  - Latin (`dir="ltr"`): `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif` (self-hosted in `public/fonts/`).
- **Scale & Mobile Rules:**
  - Minimum UI label size: **`12px` (`text-xs`)** — eliminate all `text-[9px]`, `text-[10px]`, `text-[11px]`.
  - Form inputs on mobile: **`16px` (`text-base`)** to prevent iOS Safari focus zoom (`mobile-native`).
  - Body text: **`14px–15px`** with Arabic line-height `1.65`.
  - Numbers/prices/times: `tabular-nums` + `<bdi dir="ltr">` isolation so `9:00 AM`, `09:00 - 12:00`, and `1,500 د.ج` never invert in RTL.

---

## 4. Apple-Style Icon System (`@phosphor-icons/react`)

Install `@phosphor-icons/react` (MIT, tree-shakable, optical weights matching Apple SF Symbols):

- **Bottom Navigation Bar:**
  - Inactive tab icon: `weight="regular"`, `size={22}`, `#64748B`
  - Active tab icon: `weight="fill"`, `size={22}`, `#2563EB`
- **KPI / Category Feature Cards:** `weight="duotone"`, `size={22}`, `#2563EB`
- **Action Buttons & Chevrons / Back Arrows:** `weight="bold"`, `size={18–20}`, mirrored automatically in RTL (`rtl:rotate-180` for directional arrows).

---

## 5. Unified Mobile-Native & Accessibility Standards (`mobile-native` + `a11y-debugging` + `emil-design-eng`)

1. **Viewport & Safe Areas:**
   - `index.html`: `width=device-width, initial-scale=1.0, viewport-fit=cover` (remove `user-scalable=no` & `maximum-scale=1.0`).
   - Replace `min-h-screen` with `min-h-dvh`.
2. **Touch Targets & Feedback:**
   - Every button, tab, icon button, and link: **`min-h-[44px]`** (and `min-w-[44px]` for icon buttons).
   - Tactile press feedback on buttons: `active:scale-[0.97]` with `transition-transform duration-150 ease-out` (eliminate `transition-all`).
   - Hover styles gated behind `@media (hover: hover) and (pointer: fine)` (native in Tailwind v4).
   - Never apply `select-none` to page containers (only on buttons/tabs).
3. **Unified Bottom Navigation Across All 3 Roles (`Student`, `Tutor`, `Admin`):**
   - Clean, native-feeling frosted white bottom bar (`bg-white/95 backdrop-blur-md border-t border-slate-200/80`) with `pb-[max(0.5rem,env(safe-area-inset-bottom))]`, active `Teach Blue #2563EB` `fill` icon + bold label (no giant purple floating pills).
4. **100% Arabic Localization & BiDi Hygiene:**
   - Standardize Arabic role term to **`الأساتذة`** (singular: **`أستاذ`**) across Student, Tutor, and Admin.
   - Localize all remaining English UI strings (`All Tutors`, `Top Rated`, `Price`, `Experience`, `ALL / PENDING / APPROVED / REJECTED`, `Live & Done`, `Database Active`, `OK 100%`, `DZD`, `S M T W T F S`, `حصة زوم المباشرة` → `الحصة المباشرة`).
   - Fix nested `<button>` inside `<button>` in Tutors list.
   - Add `<label htmlFor>` + `id`/`name` to every form input and `aria-label` to every icon-only button.

---

## 6. Planned Implementation Order (Phase 3+)

1. **Phase 3A — Foundation & Brand Assets:** Copy official SVGs/favicons from `Teach-Me-logo-kit.zip`, install `@phosphor-icons/react`, update `index.html` (favicon, viewport, `#2563EB` splash with `teach-me-stacked-reversed.svg`), and unify CSS tokens in `src/index.css`.
2. **Phase 3B — `AuthScreen` & `SetPasswordModal`:** Official logo, fix invisible active language button, fix RTL eye-icon overlap, `44px` tap targets, `16px` inputs, `htmlFor`/`id` labels, remove floating blobs.
3. **Phase 3C — `StudentApp`:** Solid `#2563EB` Teach Blue hero card (no purple gradient), unified Apple-style bottom bar with Phosphor `regular/fill` icons, fix nested `<button>`, localize `All Tutors` & real `جدولي` week strip, fix BiDi (`!mahdimerabti`, `9:00 AM`), add CTAs to empty states.
4. **Phase 3D — `TutorDashboard` & `AdminDashboard`:** Unified header & bottom nav with Phosphor icons, fix `TutorDashboard` real schedule day highlights & `"الحصة المباشرة"` copy, show real tutor avatar, localize all Admin tabs/KPIs/badges, remove root `select-none`.
5. **Phase 4 — Verification & Before/After:** Re-capture `360x800`, `390x844`, `430x932` screenshots in `./design/after/`, verify zero console/a11y errors in Chrome DevTools MCP, build & sync Android.
