# RELEASE gate — the owner signs, the agent never does

Prerequisites for revision 2 (shared backend): A00 answers signed · `shared-backend/S01` applied on staging then production with the Android app smoke-tested · S02 applied only after the app update ships · Chargily webhook replay test passed · A09 scenario matrix signed by owner AND leader · welcome/login screens approved side by side with the app.

Prerequisites (all checked with evidence in the PR; items that mention the API or `db-test` apply only to the legacy path): T00–T13 done · CI green on `main` · staging smoke green · test-mode payment confirmed end to end ·
017 applied on staging and production · keys rotated · demo mode asserted off · restore drill recorded · legal pages reviewed · uptime alert verified.

Cutover (owner):
1. Announce a short maintenance window. Take a manual database backup.
2. `supabase db push` to production (016, 018+, then 017 if not yet applied). Run `bash scripts/smoke.sh https://api.<domain>`.
3. Switch Chargily to live keys in Vercel Production env only; make one real small payment and refund it.
4. Promote the web project to production, point `app.<domain>`, watch error rate and webhook outcomes for 60 minutes.
5. Keep v1 reachable (read-only banner) for 14 days; delete nothing.
Rollback: Vercel Instant Rollback for web/API; DB is forward-fix only — keep the pre-cutover backup for 30 days.

Signed: ____________  Date: ________
