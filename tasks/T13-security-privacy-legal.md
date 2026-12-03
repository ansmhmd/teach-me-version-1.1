# T13 — Security, privacy and legal readiness  (HUMAN — lawyer involved)

Engineering (agent):
1. Threat model table in `docs/SECURITY.md` (assets: money, accounts, minors' data, tutor documents; attackers: student, tutor, outsider, insider) and how each is mitigated.
2. Re-run the DB attack suite and add any new tables; run `npm audit`, gitleaks, and a dependency licence check.
3. Rate limits: per-IP and per-account on login, signup, reset, checkout, review, question; account lockout/backoff; CAPTCHA (Turnstile) on signup and reset.
4. Data lifecycle: export my data, delete my account (anonymise bookings/payments required for accounting), retention schedule, consent record table, cookie/consent banner only if non-essential cookies exist.
5. Minors: age gate, parental-consent flow for under-18 students, tutor code of conduct, report-a-message/tutor button wired to admin queue.
6. Audit log immutable for admin actions (insert-only table, no UPDATE/DELETE grant).

Owner + lawyer (agent drafts, human approves — never ship unreviewed legal text):
- Terms of use, privacy policy, refund & cancellation policy, tutor agreement (independent contractor), payment terms; Algerian personal-data law 18-07 and
  transfer-abroad rules for Supabase/Vercel hosting; business registration and invoicing requirements for payments.

## Verify
`docs/SECURITY.md` + `docs/LEGAL_CHECKLIST.md` complete; legal pages exist in AR/FR/EN with "reviewed by: <name/date>" filled by the owner.
