# Teach Me — Auth Screens Preview Prototype (`./design/prototypes/auth/`)

- **Mode:** Preview only (zero existing app files touched).
- **Skills Used:** `mobile-native`, `emil-design-eng`, `a11y-debugging`

## 1. Reference Comparison & Winner

| Criterion | Reference 1 (Japan Travel / Elevated Sheet) | Reference 2 (Dolphy Appsta / Purple Waves) |
| :--- | :--- | :--- |
| Visual Modernity | Clean iOS-native bottom sheet, calm spacing, clear hierarchy | Dated purple-blue wave blobs (violates "no purple" brand rule) |
| Form Ergonomics | Full-width rounded inputs & CTA, generous whitespace | Narrow cramped buttons, tiny floating labels (`<12px`), typos |
| **Decision** | **Winner (Primary visual architecture)** | Borrowed only the multi-screen Welcome → Sign In → Sign Up flow |

## 2. Exact Design Tokens & Measurements Applied

- **Brand Palette (Zero Purple):** `#2563EB` (Teach Blue), `#0F172A` (Ink Navy), `#FFFFFF` (Elevated Sheet), `#F5F8FF` (App Background), `#BFD3FF` (Sky glow on blue only)
- **Logo:** Official Teach Me SVGs embedded verbatim (`teach-me-stacked-reversed.svg` on `#2563EB` Welcome hero; `teach-me-horizontal.svg` on Auth headers)
- **Typography:** `Cairo` (Arabic) + `Poppins` (Latin), bold headings (`28px`, within `26–30px`), body & labels min `16px`
- **Grid & Dimensions:** Strict `4/8px` grid; inputs & buttons `54px` (`52–56px` range); radius `14px` (controls) and `28px` (elevated bottom sheet); `44x44px` icon hit areas; full `RTL` + `LTR` support (`العربية` / `EN` / `FR`).
