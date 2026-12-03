# T00 — Preflight report (agent-safe steps)

Date: 2026-12-03. Scope: only the T00 steps that do not require secrets, commits, branches or a
hosted database. Human steps remain open and are listed at the end.

## Evidence

### 1. Secret files are ignored

`.gitignore` (verified lines 1–14) contains:

```text
.env
.env.*
!.env.example
*.log
supabase/.temp/
```

### 2. No secret-like files are tracked

Command:

```powershell
git ls-files | Select-String -Pattern '(^|/)\.env($|\.)|\.pem$|service[_-]?role'
```

Output (names only):

```text
apps/api/.env.example
apps/web/.env.example
```

Both are templates, not secrets. No tracked `.env`, `.pem` or `service_role` file was found.

### 3. No `.env` was opened or printed

The agent did not read `.env`, `.env.*` (except examples), `supabase/.temp/*` or any key.
`scripts/check-supabase-keys.mjs` reads env files, so it is reserved for the owner's normal terminal.

### 4. Session-bleed test prepared

`docs/T00-session-bleed-test.md` contains the 2-user staging test for F10 and a result table.

## Open human steps

- [ ] Run `node scripts/check-supabase-keys.mjs` in a normal terminal; exit code must be 0.
      Rotate any key reported as leaked before continuing.
- [ ] Create a backup branch/commit before any upgrade work (agent did **not** commit or branch).
- [ ] Run the session-bleed test on staging and record the result.
- [ ] Confirm the leader's project reference and staging project reference (refs only, never keys).

## Verdict

Agent-safe preflight checks pass: secret files are ignored and not tracked. Key rotation and the
session-bleed test are owner actions and remain **unverified** until the owner reports them.
