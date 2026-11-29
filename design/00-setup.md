# Phase 0 — UI/UX Upgrade Setup (`Teach Me`)

- **Branch:** `feat/ui-ux-redesign`
- **App Stack:** React 19 + Vite 7 + Tailwind CSS v4 + Capacitor 8 (Android)
- **Global Guardrails:** Never change business logic, Supabase schema, auth, or RLS. One phase at a time with explicit user approval.

---

## 1. Installed UI/UX, Typography, Animation & Accessibility Skills and MCP Tools

### Installed Skills (UI/UX, Typography, Motion, Accessibility)
- **UX/UI & Design Systems:** `uxui-workflow`, `design-taste-frontend` (`taste-skill`), `emil-design-eng`, `apple-design`, `mobile-native`, `break-ui`, `learn-taste`, `pick-ui-library`, `prototype`, `ask-emil`, `ask-sonner`
- **Mobbin Plugin Skills:** `best-practices`, `search`, `redesign-screen`, `plain-writing`
- **Typography:** `fontpool-typography`
- **Animation & Gestures:** `animate`, `animate-expo`, `animation-performance`, `animation-vocabulary`, `choreograph`, `gestures`, `find-animation-opportunities`, `improve-animations`, `remove-animations`, `review-animations`, `write-swift`
- **Accessibility & Browser Debugging:** `a11y-debugging`, `chrome-devtools`, `debug-optimize-lcp`

### Installed MCP Servers (UI/UX & Verification)
- **`chrome-devtools`** — `new_page`, `navigate_page`, `list_pages`, `select_page`, `close_page`, `emulate`, `resize_page`, `take_screenshot`, `take_snapshot`, `evaluate_script`, `get_css_styles`, `list_console_messages`, `list_network_requests`, `lighthouse_audit`, `click`, `fill`, `fill_form`, `type_text`, `hover`, `press_key`, `wait_for`
- **`mobbin_mobbin`** — `search_screens`, `search_flows`, `search_sections`, `list_collections`, `get_collection_contents`, `create_collection`, `save_content`, `add_comment`
- **`fontpool`** — `list_fonts`, `font_properties`, `install_font`

---

## 2. Live MCP Verification Results

| MCP Server | Status | Verification Details |
| :--- | :--- | :--- |
| **`chrome-devtools`** | **Working** | `list_pages` succeeded; `pageId: 2` is open on `http://localhost:5173/` emulated at `390x844` (`deviceScaleFactor: 3`, `isMobile: true`, `hasTouch: true`). |
| **`mobbin_mobbin`** | **Blocked (Paid Plan Required)** | `list_collections` returned: `Mobbin MCP requires a paid plan. Upgrade at https://mobbin.com/pricing?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp to continue.` |
| **`fontpool`** | **Available (No API Key)** | Connected in session (`list_fonts`, `font_properties`, `install_font`). |

---

## 3. Selected Minimal Skill Set & Priority Order

Because **Teach Me** is an existing multilingual (`AR` RTL / `EN` / `FR`) mobile-first web + Android Capacitor app (not a greenfield marketing site), we select the smallest non-overlapping set:

| Priority | Skill / MCP | Role in Teach Me UI/UX Upgrade |
| :---: | :--- | :--- |
| **1** | `mobile-native` | Platform-layer mobile feel: `100dvh`, safe-area insets, tap highlight removal, `@media (hover: hover)`, `touch-action: manipulation`, `16px` min input font size (prevent iOS/mobile zoom), `overscroll-behavior`. |
| **2** | `a11y-debugging` + **`chrome-devtools` MCP** | Accessibility & live browser verification at `390x844` and desktop: contrast fixes (e.g., invisible `EN` button), `>= 44px` tap targets, ARIA labels, focus states, zero console errors, and before/after screenshots. |
| **3** | `emil-design-eng` | Component craft & micro-interactions: tactile `:active` press feedback, purposeful transitions (no `transition: all`), restrained motion for frequent actions, crisp spacing/hierarchy, Before/After review tables. |
| **4** | `fontpool-typography` + **`fontpool` MCP** | Deliberate Arabic (`RTL`) + Latin (`LTR`) typographic hierarchy, readable scale, weights, and self-hosted font verification without defaulting blindly to generic fonts. |
| **5** | `break-ui` *(QA phase)* | Edge-case stress testing on `390px` viewports: long Arabic/French names, empty states, zero/large credit counts, and overflow checks before sign-off. |

---

## 4. Excluded Skills & Rationale

- **Mobbin skills (`best-practices`, `search`, `redesign-screen`, `plain-writing`)**: Excluded because `mobbin_mobbin` MCP is blocked on the current plan (`Mobbin MCP requires a paid plan`). Can be re-enabled if the user upgrades or shares manual reference screenshots.
- **`design-taste-frontend` (`taste-skill`)**: Excluded — engineered for marketing/company landing pages ("one section per screen", hero scenes, shaders, landing-page gate scripts) and conflicts with a functional multi-screen mobile web/Capacitor app.
- **`uxui-workflow`**: Excluded — designed for greenfield product discovery from scratch (user interviews + Claude Design canvas), whereas Teach Me already has fixed product flows and business logic that must remain untouched.
- **Individual animation skills (`animate`, `choreograph`, `gestures`, `apple-design`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `review-animations`, `animation-performance`, `animation-vocabulary`)**: Excluded from the default core set to avoid overlapping instructions with `emil-design-eng` (only invoked on demand if a specific gesture or frame-drop issue arises).
- **Non-applicable skills (`animate-expo`, `write-swift`, `ask-sonner`, `ask-emil`, `learn-taste`, `pick-ui-library`, `prototype`)**: Excluded — wrong platform/library (React Native/Expo, Swift, Sonner not in `package.json`) or redundant.
