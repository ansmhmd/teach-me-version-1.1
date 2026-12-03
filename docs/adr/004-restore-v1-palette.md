# ADR 004 — Restore the v1 color palette in v2

- Status: superseded by ADR 010 (2026-12-03)
- Date: 2026-11-27

## Context

The first v2 design used a deep teal accent with warm paper neutrals. After seeing the running app, the user said they did not like the colors and asked to bring back the old colors from v1.

v1 used an indigo/violet ramp (`#4F46E5` primary, `#818CF8` light accent), slate text (`#111827` / `#6B7280`), a soft lavender-blue radial-gradient page background, and translucent glass surfaces.

## Decision

Keep the v2 layout, components, typography and accessibility behavior, but replace the token values with the v1 palette:

- Map all v2 semantic color tokens to their v1 equivalents.
- Restore the v1 radial-gradient page background in light and dark modes.
- Restore a restrained translucent header/footer surface.
- Tint elevation shadows with indigo instead of green.

No component-level colors were introduced; all UI still consumes the shared tokens.

## Consequences

- The app now looks familiar to existing users while retaining v2's trust-focused information architecture.
- `DESIGN.md` and `src/styles/tokens.css` are the single source of truth for the palette.
- The palette is a user preference, not a claim that the former palette had better contrast; the same WCAG thresholds still apply and were rechecked with Lighthouse.
