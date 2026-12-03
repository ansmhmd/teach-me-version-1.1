-- Migration 009: Pagination indexes for ORDER BY columns
-- Purpose: Eliminate full table scans on all paginated endpoints
-- All indexes support the default ORDER BY created_at DESC pattern

-- ============================================================
-- PROFILES (GET /users — admin-only list)
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);

-- ============================================================
-- COURSES (GET /courses — public + admin)
-- ============================================================
-- Covers unfiltered list (default ORDER BY created_at DESC)
CREATE INDEX IF NOT EXISTS idx_courses_created_at ON courses(created_at DESC);
-- Covers filtered by category + created_at DESC (already have published_category but not with DESC)
-- The existing idx_courses_published_category is (is_published, category, created_at DESC) — covers filtered queries
-- This covers unfiltered: courses(created_at DESC)

-- ============================================================
-- TUTORS (GET /tutors — public + admin)
-- ============================================================
-- Already have: idx_tutors_category, idx_tutors_verified, idx_tutors_featured, idx_tutors_search
-- Missing: default ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_tutors_created_at ON tutors(created_at DESC);
-- Composite for filtered listing (verified tutors by category, newest first)
CREATE INDEX IF NOT EXISTS idx_tutors_verified_category_created ON tutors(is_verified, category, created_at DESC);

-- ============================================================
-- QUESTIONS (GET /questions — auth required)
-- ============================================================
-- Unfiltered list (admin view): ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON questions(created_at DESC);
-- Filtered by tutor_id + ORDER BY created_at DESC (tutor sees own questions)
-- Already have: idx_q_tutor ON questions(tutor_id, is_answered)
-- Need: questions(tutor_id, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_questions_tutor_created ON questions(tutor_id, created_at DESC);

-- ============================================================
-- RESOURCES (GET /resources — auth required)
-- ============================================================
-- Unfiltered list (admin view): ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_resources_created_at ON resources(created_at DESC);
-- Filtered by is_active + ORDER BY created_at DESC (non-admin view)
CREATE INDEX IF NOT EXISTS idx_resources_active_created ON resources(is_active, created_at DESC);

-- ============================================================
-- PAYMENTS (GET /payments — admin-only)
-- ============================================================
-- Already have: idx_payments_booking, idx_payments_status
-- Missing: default ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

-- ============================================================
-- BOOKINGS (GET /bookings — all roles, filtered)
-- ============================================================
-- Already have: idx_bookings_student(tutor_id, status), idx_bookings_tutor(tutor_id, status)
-- Missing: admin unfiltered ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
-- Student filtered: bookings(student_id, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_bookings_student_created ON bookings(student_id, created_at DESC);
-- Teacher filtered: bookings(tutor_id, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_bookings_tutor_created ON bookings(tutor_id, created_at DESC);

-- ============================================================
-- Summary: 11 new indexes created
-- ============================================================
-- idx_profiles_created_at
-- idx_courses_created_at
-- idx_tutors_created_at
-- idx_tutors_verified_category_created
-- idx_questions_created_at
-- idx_questions_tutor_created
-- idx_resources_created_at
-- idx_resources_active_created
-- idx_payments_created_at
-- idx_bookings_created_at
-- idx_bookings_student_created
-- idx_bookings_tutor_created
