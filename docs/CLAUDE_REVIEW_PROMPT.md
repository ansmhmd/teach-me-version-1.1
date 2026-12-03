# Paste this to Claude

Use this prompt when starting a new Claude session with the project folder or handoff bundle.

```text
You are reviewing and continuing the Teach Me remaster.

First read, in this order:
1. CLAUDE.md
2. docs/HANDOFF.md
3. docs/GITHUB_V11_ANALYSIS.md
4. docs/SPEC.md
5. DESIGN.md
6. docs/adr/001-parallel-v2.md
7. docs/adr/002-v2-frontend-stack.md
8. docs/adr/003-api-reliability-hardening.md
9. docs/adr/004-restore-v1-palette.md
10. docs/CODE_MAP.md
11. docs/ARCHITECTURE.md
12. docs/BUILD_AND_VERIFY.md
13. docs/KNOWN_GAPS.md
14. docs/REVIEW_QUESTIONS.md
15. docs/research.md

Then read the actual source under apps/web-v2/src, apps/api/src and supabase/migrations.
Do not rely only on the docs — they are an index.

Context:
- v1 (apps/web) is working and must stay runnable.
- v2 (apps/web-v2) is a parallel remaster focused on trust and reliability.
- The API is shared; changes must be additive and backward-compatible.
- Languages are Arabic, French and English with first-class RTL.
- v2 uses the leader's Teach Blue design system (ADR 010): `#2563EB`, Alexandria, Phosphor, pill controls.
- The external GitHub repo `mahdimerabti/teach-me-version-1.1` is a different lineage: its `main`
  is a 5-file stub and its real app is on `v1.1`. Use it only as a read-only reference.
- Most v2 work is uncommitted. Do not commit or push unless I ask.
- Never copy or print .env files; they contain real-looking Supabase secrets.

Your job:
A. Produce a full review: architecture, code structure, functions/components, data flow,
   design system, accessibility, i18n/RTL, security, reliability, tests, build and docs.
B. Answer every question in docs/REVIEW_QUESTIONS.md with evidence from the code.
C. Rank defects and missing work by release risk.
D. Propose a concrete upgrade plan in small vertical slices.
E. When I approve a slice, implement it, update docs/ADRs, and verify with:
   - apps/web-v2: npm run typecheck, npm test, npm run build
   - apps/api: npm run build
   - apps/web: npm run build
F. End every response with: what changed, how verified, decisions, known gaps, next steps.

Start with the review only. Do not change code until I approve a slice.
```
