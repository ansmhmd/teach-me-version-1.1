# DESIGN_SYSTEM.md — Teach Me Visual Identity System

> **Superseded for `apps/web-v2` on 2026-12-03.** The active design contract is `DESIGN.md`
> (Teach Blue, Alexandria, Phosphor — see `docs/adr/010-teach-blue-palette.md`) and the tokens in
> `apps/web-v2/src/styles/tokens.css`. This file is kept for the v1 app and historical context; do
> not use its indigo/violet values in new work.

> **Last updated**: July 2026
> **Product**: Teach Me — Algerian online tutoring platform
> **Stack**: React 19 + Vite 8 + Tailwind CSS v4 + Lucide React (v1 app)

---

## [TOKENS]

### Color Palette

| Token | Hex | Tailwind | Role |
|-------|-----|----------|------|
| `primary` | `#4f46e5` | `primary-600` | Core brand, CTAs, active states |
| `accent` | `#8b5cf6` | `violet-500` | Gradient partner, hover accents |
| `surface` | `#ffffff` | `white` | Cards, panels, inputs |
| `surface-alt` | `#f8fafc` | `slate-50` | Table headers, secondary surfaces |
| `ink` | `#111827` | `gray-900` | Primary text, headings |
| `ink-muted` | `#6b7280` | `gray-500` | Labels, captions, metadata |

**Brand gradient** (logotype only): `primary-600 → violet-500 → cyan-500` (#4f46e5 → #8b5cf6 → #06b6d4)

**Glass surfaces**:
- `.glass`: `rgba(255,255,255,0.6)` + `blur(20px)` + `saturate(160%)` — navs, sidebars
- `.glass-strong`: `rgba(255,255,255,0.78)` + `blur(28px)` + `saturate(180%)` — modals, dropdowns

**Ambient background** (`.app-bg`):
- Layered radial gradients: indigo(0.14) + violet(0.14) + sky(0.12) over white-to-lavender

### Status Colors

| Status | Background | Text | Ring |
|--------|-----------|------|------|
| `pending` | `amber-50` | `amber-600` | `amber-500/20` |
| `confirmed` | `green-50` | `green-600` | `green-500/20` |
| `cancelled` | `red-50` | `red-600` | `red-500/20` |
| `completed` | `blue-50` | `blue-600` | `blue-500/20` |

---

## [TYPE_CHARACTER]

### Font: Outfit (Google Fonts)

**Character**: Geometric humanist — clean geometry with soft terminals, high x-height. Approachable but not childish, modern but not cold. Correct for an educational platform.

**Stroke contrast**: Low-to-medium (uniform stroke width with subtle variation)
**x-height**: High (approximately 72% of cap height) — excellent readability at small sizes
**Terminals**: Softly rounded — friendly without being juvenile

### Type Scale

| Role | Weight | Size | Line-Height | Letter-Spacing | Usage |
|------|--------|------|-------------|----------------|-------|
| Display | 800 (Extrabold) | 3rem (48px) | 1.1 | -0.025em | Auth screen title only |
| H1 | 700 (Bold) | 1.5rem (24px) | 1.3 | -0.01em | Page titles |
| H2 | 600 (SemiBold) | 1.125rem (18px) | 1.4 | 0 | Section headings |
| Body | 500 (Medium) | 0.875rem (14px) | 1.6 | 0 | Primary text |
| Caption | 500 (Medium) | 0.75rem (12px) | 1.5 | 0.025em | Labels, badges |
| Stat | 700 (Bold) | 1.5rem (24px) | 1.2 | -0.01em | Dashboard numbers |

### Weights in Use

- **500** (Medium): Body text, labels, captions, table headers (uppercase)
- **600** (SemiBold): Section headings, nav items, card titles
- **700** (Bold): Page titles, stat values, logotype (nav)
- **800** (Extrabold): Auth screen display title only
- **300/400**: NOT used (intentionally excluded for bold brand personality)

---

## [LOGO_SYSTEM]

### Type: Combination Mark (Symbol + Wordmark)

**Symbol**: "TM" monogram in indigo (#4f46e5) rounded rectangle
- `public/icons/icon-192.svg`: 192×192, `rx="32"`
- `public/icons/icon-512.svg`: 512×512, `rx="64"`

**Wordmark**: "Teach Me" in Outfit Extrabold with `.text-gradient`

### Clear Space

Minimum 1× the height of "T" on all sides. No text or elements may enter this zone.

### Monochrome Version

Solid `#4f46e5` (no gradient) for constrained contexts (print, single-color UI).

### Test Results

| Context | Status | Notes |
|---------|--------|-------|
| Favicon (16×16) | ⚠️ NEEDS FIX | Currently using Vite default `vite.svg` — needs custom favicon |
| Light background | ✅ | Indigo on white, clear contrast |
| Dark/colored background | ✅ | White version on indigo works |

---

## [MOTION_SPEC]

### Easing Curves

| Curve | Value | Use |
|-------|-------|-----|
| Decelerate | `cubic-bezier(0.22, 1, 0.36, 1)` | Page reveals, modal entry, slide-in |
| Standard | `ease` | Button press, hover lift |
| Linear | `linear` | Loading spinners (infinite) |

### Durations

| Animation | Duration | Trigger |
|-----------|----------|---------|
| `fade-in` | 0.5s | Error/success messages, overlays |
| `fade-in-up` | 0.6s | Page transitions, content reveals, auth card |
| `scale-in` | 0.35s | Dropdowns, modals |
| `slide-in-right` | 0.4s | Mobile menu (tutor layout) |
| `float` | 9s | Ambient orbs (fast) |
| `float-slow` | 14s | Ambient orbs (slow) |
| Button press | 0.3s | `active:scale-[0.97]` |
| Hover lift | 0.3s | `hover:-translate-y-0.5` |

### Micro-interactions

- **Button press**: `scale-[0.97]` (3% shrink)
- **Nav hover**: `-translate-y-0.5` (2px lift)
- **Avatar hover**: `scale-105` (5% grow)
- **Close button**: `rotate-90` (90° rotation)
- **Dropdown items**: `pl-5` nudge right on hover

### Reduced Motion

`@media (prefers-reduced-motion: reduce)` kills all animation durations to 0.01ms. Fully implemented.

---

## [ICON_SYSTEM]

**Library**: Lucide React v1.23
**Stroke**: 1.5px (consistent across all icons)
**Line caps**: Round
**Line joins**: Round

### Sizing Convention

| Size | Tailwind | Usage |
|------|----------|-------|
| Tiny | `w-3 h-3` | Inline badges, status dots |
| Small | `w-4 h-4` | Nav items, form field icons, metadata |
| Medium | `w-5 h-5` | Header actions, sidebar items |
| Large | `w-6 h-6` | Card icons, stat icons |
| XL | `w-8 h-8` | Empty states, loading spinners |

### Color Convention

| Context | Color | Class |
|---------|-------|-------|
| Default/muted | `gray-400` | `text-gray-400` |
| Interactive hover | `primary-600` | `hover:text-primary-600` |
| Section accent | `primary-600` | `text-primary-600` |
| Success action | `green-600` | `text-green-600` |
| Danger action | `red-600` | `text-red-600` |
| Info action | `blue-600` | `text-blue-600` |

---

## [COMPONENT_MAP]

### Shared Core (ui.tsx)

| Component | States | Notes |
|-----------|--------|-------|
| `Button` | primary/secondary/outline/ghost × sm/md/lg × loading/disabled | 4 variants, 3 sizes |
| `Input` | default/focus/error × with/without icon | Glass-style, `bg-white/50 backdrop-blur-md` |
| `Select` | default/focus × with/without icon | Glass-style, matching Input, custom chevron |
| `Textarea` | default/focus × with/without label | Glass-style, matching Input, `resize-none` |
| `Card` | default/hover × with/without padding | Glass surface, optional `interactive-lift` |
| `Badge` | default/success/warning/error | Glass-style, ring borders |
| `Avatar` | image/initials × sm/md/lg | Gradient fallback, ring + shadow |
| `Modal` | open/closed × with/without title | Escape key, backdrop blur, `scale-in` |
| `Pagination` | active/inactive/disabled pages | Glass-style, gradient active |
| `LoadingSpinner` | spinning | `Loader2` icon, `animate-spin` |

### Domain Components (to create)

| Component | Purpose | Priority |
|-----------|---------|----------|
| `StatCard` | Admin/tutor dashboard stat display | HIGH |
| `DataTable` | Admin table with header + rows | HIGH |
| `StatusBadge` | Booking/payment status indicator | HIGH |
| `EmptyState` | Consistent empty/error states | MEDIUM |

---

## [SIGNATURE_ELEMENT]

**The `.app-bg` multi-gradient background** — a layered radial gradient wash (indigo + violet + sky) over white-to-lavender, combined with floating animated gradient orbs.

This creates a "luminous classroom" atmosphere unique to Teach Me. The orbs breathe life into the interface without being distracting — they're always `pointer-events-none` and `blur-3xl`.

---

## [GRID_SYSTEM]

- **Base unit**: 8px (all spacing multiples of 8)
- **Container**: `max-w-7xl` (1280px) centered
- **Breakpoints**: Tailwind defaults (sm=640, md=768, lg=1024, xl=1280)
- **Gaps**: `gap-4` (16px) cards, `gap-6` (24px) sections
- **Content padding**: `px-4 sm:px-6 lg:px-8` (16→24→32px)
- **Standard vertical rhythm**: `space-y-6`

---

## [ORPHANS & PENDING]

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | Create DESIGN_SYSTEM.md | DONE | This file |
| 2 | Fix input inconsistency (5 distinct CSS patterns across 9 files) | DONE | Standardized to glass-style Input; AuthScreen, BookingFlow, LiveSession, ReceiptUpload, SettingsPage, ProfilePage all migrated |
| 3 | Remove dead CSS (pulse-glow, shimmer) | DONE | Removed from index.css |
| 4 | Migrate admin pages to shared components | DONE | TutorManager, CourseManager, PaymentVerification — shared Button, Badge, Card, Pagination, LoadingSpinner + client-side pagination (10/page) |
| 5 | Create custom favicon | DONE | Uses existing icon-192.svg, updated index.html |
| 6 | Standardize AuthScreen to use shared Input | DONE | Uses shared Input component now |
