# A00 — Decisions and access with the leader  (HUMAN: owner + leader; agent only prepares the questions)

Agent: write `docs/A00-decisions.md` with this table (defaults pre-filled) and stop. The owner takes it to the leader and pastes the answers back.

| # | Question | Default |
|---|---|---|
| 1 | Is the leader's Supabase project the single shared backend for app + web? | yes |
| 2 | Staging: create a clone of his schema (from `supabase db dump`) so the web is built and tested without touching production? | yes (new project `teachme-staging`) |
| 3 | Font: Alexandria (shipped) or IBM Plex Sans Arabic + Plus Jakarta Sans (documented)? | Alexandria |
| 4 | Default language when nothing is stored? | AR |
| 5 | Web domain, and the Vercel team/project name | owner decides |
| 6 | Who reviews and applies schema changes? Process for PRs into his repo (`main` is a 5-file stub; real work is on branch `v1.1`) | leader reviews, owner applies, agent writes the PRs |
| 7 | Desktop layout beyond the framed card (top-nav ≥1024px)? | yes |
| 8 | Logo kit and fonts approved for the web (fonts are OFL) | yes |
| 9 | Chargily: business account and test keys available? Which methods (EDAHABIA, CIB)? | test mode first |
| 10 | Is the Android app being updated for S02 (explicit tutor columns, review RPC, PKCE-only OAuth, assetlinks)? Who and when? | leader, before S02 |

Human steps: obtain read access to the leader's repo, a Supabase staging project, and the Auth settings (redirect URLs, providers, SMTP). Never request or paste service-role keys, Chargily secrets or VAPID private keys into the agent chat.

## Verify
`docs/A00-decisions.md` has an answer, a date and an owner for every row. If #1 is "no", stop: the rest of the A-track assumes yes and `docs/adr/008` must be rewritten first.
