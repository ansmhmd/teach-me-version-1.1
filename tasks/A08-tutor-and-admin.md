# A08 — Tutor onboarding, tutor dashboard, admin dashboard

1. Tutor onboarding (7 steps from `TutorRegisterScreen`: basic info, subjects/rate, schedule, intro video, meeting settings, verification documents, review/submit): resumable draft, per-step validation, AR/FR/EN, uploads via Storage with type/size limits (`avatars` public; `id-documents`, certificates private; `tutor-videos` private+signed). Status `pending` until an admin approves; show a clear "under review" state.
2. Tutor dashboard tabs: home (today, upcoming, earnings in credits), messages, questions (answer → direct `questions.update` is allowed today), schedule (create/delete slots through the existing path; conflict warnings), profile (edit the safe columns only; `rating`, status, verification are read-only), live start/stop.
3. Admin (role from the server only): overview KPIs, tutor moderation queue (approve/reject/suspend with reason, document viewer via short-lived signed URLs, audit trail), sessions list, finance (credit ledger, orders, refunds when A05 exists). Every admin action is an RPC that checks `is_admin()`; no `select('*')` on `tutors` (use `admin_list_tutors()` after S02).
4. Notifications to tutors/students on approval/rejection (admin insert into `notifications` stays as today).
5. Desktop layouts (≥1024px) for tutor and admin dashboards: tables with sticky headers, filters, bulk actions — same tokens and components.

## Verify
Staging: register as tutor → upload documents → admin approves → tutor appears in public directory; suspended tutor disappears; admin cannot be created from the UI or via a forged role in the sign-up payload (test it).
