# Alignment with the leader's v1.1 app (revision 2 of the upgrade pack)

Inputs studied: `github-teach-me-v1.1-reference.zip` (repo `mahdimerabti/teach-me-version-1.1`, branch `v1.1`, commit `8650a65`, 197 files, plus the team's own analysis notes).
Evidence labels: **[R]** reproduced on PostgreSQL 16 · **[R~]** reproduced on an approximated replay (the leader's migrations cannot rebuild the schema alone, see 2.3) · **[C]** read in code · **[T]** taken from the leader's audit notes.

## 1. What the leader built (and what it means for the web)

A single Vite + React 19 + Tailwind 4 SPA, wrapped by Capacitor 8 as the Android app `com.teachme.app`. **There is no API server**: the client talks to Supabase directly
(PostgREST + 14 `SECURITY DEFINER` RPCs + 2 Edge Functions: `create-chargily-checkout`, `send-live-push`). Money is **credits**: free-trial credits, packages, multi-slot booking
that spends credits, live sessions with Jitsi + a whiteboard, realtime chat, push notifications, reviews, tutor onboarding (7 steps with ID documents), admin (tutors, sessions, finance).
Design: Teach Blue `#2563EB`, white surfaces, pill controls, glass bottom sheets, Alexandria font, Phosphor icons, AR/EN/FR with RTL.

The leader wants the web project to **match, sync and work with it as a whole**. That has one consequence that overrides parts of the first pack:
the web and the Android app must share **one Supabase project and one schema**, and that schema is the leader's, because the shipped app already depends on it.

## 2. Decision (ADR 008, default; confirm in task A00)

| Topic | Before (pack rev 1) | Now |
|---|---|---|
| Backend | Own NestJS API + migrations 001–017 on a separate schema | **Leader's Supabase project and schema are the single backend.** The web uses supabase-js (auth, RPCs, Realtime, Storage), exactly like the app |
| "API is the only writer" (ADR 005) | NestJS service role | **Same principle, new carrier:** SECURITY DEFINER RPCs and Edge Functions are the only writers for money, credits, bookings, rooms, verification; Data API stays read-mostly |
| NestJS `apps/api`, migrations 001–017, tasks T03–T06 | The release path | **Frozen legacy.** Kept in the repo for reference; never deployed, never applied to the shared project |
| Design | Indigo/violet web-v2 theme | **Teach Blue** (DESIGN.md replaced) |
| Login pages | Not built | **Pixel-matched** to the app (DESIGN.md section 8, task A02) |

> ⚠️ **Never run migrations 001–017 (or `scripts/db-test.sh` fixtures) against the leader's Supabase project.** Table names overlap (`profiles`, `tutors`, `bookings`, `reviews`) with different shapes. They belong to the legacy schema only.

### 2.1 Why not keep two backends and "sync" them
Two schemas mean two user tables, two credit systems and two sets of rules for the same student. Any sync layer would be a third system to secure. One schema removes the problem.

### 2.2 What stays valid from rev 1
T00 (keys/secrets), T02 (Supabase projects; now: the leader's project + a staging clone), T08–T13 (front-end hardening, tests, CI, Vercel, ops, legal) apply to the new web app. `tasks/STATUS.md` has the exact keep/modify/superseded table.

### 2.3 The leader's migration chain is not a rebuildable source of truth [R]
`20260709…_multi_session_credits_live.sql` starts by altering `public.tutors`, which no migration creates; the base tables only exist in `supabase/complete_schema.sql`, which the leader's own notes call stale
(hardcoded admin emails, `using (true)` on profiles), and replaying migrations on top of it collides ("already exists"). So: **the live database is the truth**. Task A03 starts with `supabase db dump` of the leader's staging project.

## 3. Security status of the shared backend

Reproduced on an approximated replay of the leader's schema (stub auth + `complete_schema.sql` + all migrations, errors tolerated); re-verify on the real dump:

| # | Finding | Evidence | Fix |
|---|---|---|---|
| L1 | Anonymous users can read base-table `tutors` including `email`, `phone`, `id_document_url`, `certificates` (policy has no role limit, anon key ships in every bundle) | [R~] + [T] | S01 (anon), S02 (signed-in users) |
| L2 | Any signed-in user can insert themselves into any live room (`room_participants` INSERT `auth.uid()=user_id`) | [R~] + [T] | S01 |
| L3 | A student can insert their own `confirmed` booking at price 0 (`bookings` policy is `FOR ALL`) — the table is legacy (the app uses RPCs) | [R~] | S01 |
| L4 | `approved_tutors_public` exposes `active_session_url` (live-class link) to anon | [C] + [R~] | S01 (new `public_tutors_directory` without it) |
| L5 | Most SECURITY DEFINER RPCs are executable by `anon` (default PUBLIC grant); `register_user_account(email, password, …)` creates auth users from SQL and no client code calls it | [R~] + [C] | S01 |
| L6 | `book_sessions` takes `credit_cost` from the client, never checks balance, ignores `hourly_rate` | [T], signature [R~] | A03 (RPC rewrite) |
| L7 | Chargily checkout is a mock on the client; the real Edge Function is never called; no webhook exists, so purchases cannot be fulfilled | [T] + [C] | A05 |
| L8 | Android OAuth puts tokens into WebView URLs; custom-scheme deep link; implicit tokens accepted | [T] | Android app task for the leader (A09 list) |
| L9 | Role escalation (`profiles.role='admin'`) and tutor self-approval are **already blocked** by guard triggers `enforce_profile_role_guard` / `enforce_tutor_status_guard` | [R~] | keep; add to tests |
| L10 | App code falls back to hard-coded production URL/key; role fallback from `localStorage`/`user_metadata`; passwords trimmed on login but not on sign-up; client-only lockout | [C] + [T] | A02 (web must not copy these) |
| L11 | Tutors write their own row with `upsert` (including `rating`/`review_count` unless guarded) and students `insert` reviews directly | [C] | S02 + RPC for reviews |

Migration `shared-backend/S01_safe_hardening.sql` fixes L1 (anon), L2, L3, L4, L5 **without breaking the v1.1 client**: a multi-line scan of every `.from(x).insert/update/upsert/delete` in the app proves
it never writes `bookings`, `credit_transactions`, `packages`, or inserts `rooms`/`room_participants` directly. 16 assertions pass and it is idempotent (`bash scripts/leader-schema-test.sh <path to repo-v1.1>`).
S02 (tutor PII for signed-in users, direct review inserts, tutor self-writes) **does break** the current app queries (`select('*')` on `tutors`, direct upserts), so it is gated behind an app update (A03).

## 4. Feature parity map (web-v2 today vs the app)

| Area | Leader v1.1 | web-v2 today | Task |
|---|---|---|---|
| Welcome + sign in/up/forgot, role toggle, Google, set-password modal | ✅ glass design | ❌ none | A02 |
| Language switcher AR/EN/FR + RTL | ✅ | ✅ (needs Teach Blue + Alexandria) | A01 |
| Home, categories → subjects → levels, tutors list, tutor profile | ✅ | partial (home, tutors) | A04 |
| Multi-slot booking, available slots, schedule | ✅ RPC `get_available_slots`, `book_sessions` | ❌ | A04 |
| Credits: free-trial claim, packages, balance badge, history | ✅ | ❌ | A04 |
| Payments (Chargily) | ❌ mock | ❌ | A05 |
| Chat/conversations, notifications, follows, web push | ✅ | ❌ | A06 |
| Live classroom (Jitsi, whiteboard, participants, draw permission) | ✅ | ❌ | A07 |
| Reviews (`get_tutor_reviews`, `can_i_review_tutor`) | ✅ | partial | A04 |
| Tutor onboarding (7 steps) + tutor dashboard | ✅ | ❌ | A08 |
| Admin: overview, tutors moderation, sessions, finance | ✅ | ❌ | A08 |
| PWA/installable, offline shell, SEO | ❌ push-only `sw.js` | partial | T08 (kept) |
| Tests/CI | ❌ none | partial | T09/T10 (kept) |

What web-v2 keeps as its advantage: React Router (deep links), TanStack Query, strict TS, tests, i18n structure, bundle discipline, SEO/prerender plan. What it must not lose: correctness over screen-for-screen copying — match the **look, flows and data model**, not the app's bugs.

## 5. Web-specific decisions the leader must confirm (task A00 has defaults)
1. Shared backend = leader's Supabase (default yes). 2. Who owns/apply migrations to staging and production (default: leader approves, owner applies, agent writes PRs).
3. Font: Alexandria (as shipped) vs IBM Plex Sans Arabic + Plus Jakarta Sans (as documented) — default Alexandria. 4. Default language: AR (default) vs EN.
5. Domain and Vercel project names (the app currently points at `teachmelearn.netlify.app` and `teach-me-app-one.vercel.app`). 6. Does the web need desktop layouts beyond the framed card (default yes: top-nav layout ≥1024px).
7. Brand assets and fonts licensing sign-off (OFL fonts are fine; the logo kit is the leader's).
