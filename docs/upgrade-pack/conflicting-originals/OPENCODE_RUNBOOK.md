# How to hand this to OpenCode + Big Pickle (owner's checklist)

0. **Revision 2 changes:** this pack now also REPLACES `DESIGN.md` (Teach Blue) and adds `apps/web-v2/src/styles/tokens.css`, `design-reference/` (logos, fonts, login screenshots, email templates from the leader), `shared-backend/` and tasks A00–A09. Start with `docs/LEADER_ALIGNMENT.md`, then `tasks/STATUS.md`.
   Put the leader's reference folder somewhere read-only (e.g. next to the repo) and tell the agent its path as `REFERENCE_DIR`. Never let the agent edit it.
1. Unzip the pack **over the repo root** (it adds files; it replaces `DESIGN.md` and `supabase/migrations/005_schema_enrichment.sql`; the latter only matters for the legacy path).
   Commit it on a branch: `git switch -c upgrade/pack && git add -A && git commit -m "chore: upgrade pack"`.
2. Install OpenCode (see opencode.ai), run `opencode` in the repo root, then `/connect` and choose OpenCode Zen (the free tier includes Big Pickle).
   `opencode.json` already sets `opencode/big-pickle`. Run `/models` to confirm; if it is unavailable or rate-limited, pick any other model — the task files do not depend on it.
3. Privacy: free-tier models may use prompts to improve the model. The repo must contain no secrets (T00). Never paste keys into the chat.
4. Start with T00, then A00 (take its table to the leader), then A01, A02 …; see `tasks/STATUS.md`. One task per session, then review `git diff` and the report before the next.
   Command: `opencode run "Read AGENTS.md, then execute tasks/T01-baseline-migrations-and-db-tests.md exactly. Stop after Verify and write the final report."`
5. Big Pickle can drift on long sessions. If it starts editing files outside the task, rewrites tests to pass, or loops on one error: stop, `git restore .`, restart the session.
   Rule of thumb: never accept a green result you cannot see in pasted command output.
6. Your PC (i5, 8 GB, Windows 10) should not run Docker/local Supabase. Push the branch and read the CI `db` job instead.
7. Merge to `main` only through PRs after CI is green. Production steps are in `tasks/RELEASE.md` and are yours alone.
