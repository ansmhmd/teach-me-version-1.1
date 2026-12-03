# Handoff — Teach Me v2

This is the entry point for a new agent (Claude) reviewing or continuing the project.

## Short version

Teach Me v1 is a working tutoring marketplace. `apps/web-v2` is a parallel remaster focused on
trust and reliability. v1 must keep running until the user explicitly approves cutover. The API
is shared and must only change in additive/backward-compatible ways.

On 2026-12-03 the v2 web switched to the leader's **Teach Blue** design system (ADR 010, superseding
ADR 004): white + `#2563EB`, self-hosted Alexandria, Phosphor icons, the leader's logo kit and real
PWA icons. The indigo originals are preserved for rollback in
`docs/upgrade-pack/conflicting-originals/`. A01 is done; A02 (auth screens) is next.

## What Claude should do first

1. Read `CLAUDE.md`, `docs/GITHUB_V11_ANALYSIS.md`, `docs/SPEC.md`, `DESIGN.md`, all `docs/adr/*.md`.
2. Read `docs/upgrade-pack/README.md`, `docs/A00-decisions.md` and `docs/adr/009-upgrade-pack-adoption.md`
   before using `tasks/` — the upgrade pack is a gated track, not an automatic cutover.
3. Read `docs/CODE_MAP.md` for the source tour, then open the real files.
4. Read `docs/ARCHITECTURE.md` for data/control flow.
5. Read `docs/BUILD_AND_VERIFY.md` for the verified baseline.
6. Read `docs/KNOWN_GAPS.md` before proposing “done”.
7. Run the verification commands before making claims.
8. Work in small vertical slices and update docs/ADRs with every significant decision.

## Source locations

| Area | Path |
| --- | --- |
| New web app | `apps/web-v2/src` |
| Existing API | `apps/api/src` |
| Database migrations | `supabase/migrations` |
| Design system | `DESIGN.md`, `apps/web-v2/src/styles`, `apps/web-v2/src/shared/ui` |
| Product spec | `docs/SPEC.md` |
| Decisions | `docs/adr/` |
| Research | `docs/research.md` |

## Reviewer checklist

- Does the v2 trust story hold up against Wyzant / italki / Tutor.com findings?
- Are all loading, empty, error and success states implemented?
- Is RTL correct in every component, including icons and mixed-direction strings?
- Are demo data and real data clearly distinguished?
- Are all API changes backward-compatible with v1 clients?
- Does migration 015 work against a real Postgres/Supabase instance?
- Are there authorization checks on every resource?
- Is any secret accidentally present in source or docs?

## Detailed maps

- `docs/CODE_MAP.md` — file-by-file map of v2, API and migrations
- `docs/ARCHITECTURE.md` — architecture and request/data flow
- `docs/KNOWN_GAPS.md` — what is unfinished or risky
- `docs/REVIEW_QUESTIONS.md` — prioritized questions for Claude to answer

## Safety

Do not copy `.env` files into any handoff bundle. They contain real-looking Supabase credentials,
including a service-role key. Use `.env.example` only.

Do not commit or push. The repo is on `main` tracking `origin/main`, and most of this work is
still uncommitted, including pre-existing v1 cart changes.
