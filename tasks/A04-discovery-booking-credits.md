# A04 — Student core: discovery, booking, credits (parity with the app)

Use `docs/CONTRACT.md` and the hooks from A03. Visual target: the app's StudentApp screens (`design/before/student-*.png` show the app's layout; apply the Teach Blue rules in DESIGN.md, not the old purple).
1. Home (hero in Teach Blue, categories, live-now strip, top tutors), Categories → Subjects → Levels flow from the static catalog (`src/lib/db.ts` in his repo is the data to port; keep it as a typed JSON file with AR/FR/EN names).
2. Tutors list (view `approved_tutors_public` for signed-in users; `public_tutors_directory` for guests/SEO), filters (subject, language, price, online/live), sort, cursor pagination, empty/error states. Tutor card: no nested buttons; favorite and chat are separate 44px targets.
3. Tutor profile: video intro (`tutor-videos` bucket, signed URLs), bio, subjects, languages, real reviews via `get_tutor_reviews`, follow/unfollow, "Book" + "Message".
4. Booking: `get_available_slots(p_tutor_id, p_from, p_to)` → multi-slot picker (≤ 10), shows credit cost and balance BEFORE confirming, `book_sessions` with an idempotency key, handles "insufficient credits" (→ packages) and "slot taken" (refresh slots). Timezone shown explicitly (Africa/Algiers) and stored as such.
5. Credits: balance badge (`credit_balance`), free-trial claim once (`claim_free_trial_credits`, button hidden after use), packages screen (`packages` view), history screen (`credit_transactions`), expiry shown.
6. My sessions/schedule: week strip with real data, upcoming/past, join button enabled only inside the join window (`JoinSessionButton` rules), cancel rules per server.
7. Reviews: after a completed session `can_i_review_tutor` → `submit_review` (S02) or the current insert path until S02 ships; one review per session.
8. All strings AR/EN/FR, RTL, 375/390/430 and ≥1024 layouts; skeletons; Lighthouse ≥ 95 mobile on `/`, `/tutors`, `/tutors/:id`.

## Verify
Playwright on staging: new student → claim trial → book 2 slots → credits drop by the server cost → slot disappears for a second student; insufficient credits path; AR screenshot set at 390px attached.
