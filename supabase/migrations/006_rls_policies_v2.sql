-- 006_rls_policies_v2.sql
-- Comprehensive Row-Level Security covering ALL tables
-- Replaces and extends 002_rls_policies.sql
-- Applied AFTER 005_schema_enrichment.sql

-- ============================================================
-- PART 1: DROP OLD POLICIES (to recreate cleanly)
-- ============================================================

-- We drop policies from 002 and 004 that are being replaced.
-- Policies on unchanged tables (notifications, questions, resources) are kept.

DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('profiles', 'tutors', 'schedules', 'courses', 'bookings', 'payments')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p.policyname, p.tablename);
  END LOOP;
END;
$$;

-- ============================================================
-- PART 2: NEW POLICIES
-- ============================================================

-- Enable RLS on new tables
ALTER TABLE course_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- ----- profiles -----
-- SELECT: own or admin
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "profiles_select_admin" ON profiles
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- UPDATE: own or admin
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "profiles_update_admin" ON profiles
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');
-- INSERT: own (during registration) or admin
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_insert_admin" ON profiles
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- ----- tutors -----
-- SELECT: verified tutors public; all for admin
CREATE POLICY "tutors_select_public" ON tutors
  FOR SELECT USING (is_verified = true);
CREATE POLICY "tutors_select_admin" ON tutors
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- INSERT/UPDATE: own or admin
CREATE POLICY "tutors_insert_own" ON tutors
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutors_update_own" ON tutors
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "tutors_update_admin" ON tutors
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- ----- schedules -----
-- SELECT: public (needed for tutor cards)
CREATE POLICY "schedules_select_public" ON schedules
  FOR SELECT USING (true);
-- ALL: tutor manages own schedules; admin manages all
CREATE POLICY "schedules_manage_own" ON schedules
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id)
  );
CREATE POLICY "schedules_manage_admin" ON schedules
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- ----- courses -----
-- SELECT: published courses public; all for admin
CREATE POLICY "courses_select_published" ON courses
  FOR SELECT USING (is_published = true);
CREATE POLICY "courses_select_admin" ON courses
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- ALL: admin only
CREATE POLICY "courses_manage_admin" ON courses
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- ----- course_sections -----
-- SELECT: if parent course is published, or admin
CREATE POLICY "cs_select_published" ON course_sections
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM courses WHERE id = course_id AND is_published = true)
  );
CREATE POLICY "cs_select_admin" ON course_sections
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- ALL: admin only
CREATE POLICY "cs_manage_admin" ON course_sections
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- ----- course_materials -----
-- SELECT: free preview, OR student has confirmed/completed booking, OR admin
CREATE POLICY "cm_select_preview" ON course_materials
  FOR SELECT USING (is_free_preview = true);
CREATE POLICY "cm_select_enrolled" ON course_materials
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM course_sections cs
      JOIN bookings b ON b.course_id = cs.course_id
      WHERE cs.id = section_id
        AND b.student_id = auth.uid()
        AND b.status IN ('confirmed', 'completed')
    )
  );
CREATE POLICY "cm_select_admin" ON course_materials
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- ALL: admin only
CREATE POLICY "cm_manage_admin" ON course_materials
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- ----- bookings -----
-- SELECT: own (student), assigned (tutor), or admin
CREATE POLICY "bookings_select_student" ON bookings
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "bookings_select_tutor" ON bookings
  FOR SELECT USING (auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id));
CREATE POLICY "bookings_select_admin" ON bookings
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- INSERT: student creates own
CREATE POLICY "bookings_insert_student" ON bookings
  FOR INSERT WITH CHECK (auth.uid() = student_id);
-- UPDATE: admin only (status changes)
CREATE POLICY "bookings_update_admin" ON bookings
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- ----- payments -----
-- SELECT: own (student) or admin
CREATE POLICY "payments_select_student" ON payments
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "payments_select_admin" ON payments
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- INSERT: student creates own
CREATE POLICY "payments_insert_student" ON payments
  FOR INSERT WITH CHECK (auth.uid() = student_id);
-- UPDATE: admin only (approve/reject)
CREATE POLICY "payments_update_admin" ON payments
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- ----- questions (tutor-only Q&A) -----
-- Existing policies on `questions` table are kept from 002_rls_policies.sql:
--   "Students create questions"      INSERT (auth.uid() = student_id)
--   "Students read own questions"    SELECT (auth.uid() = student_id)
--   "Tutors read assigned questions" SELECT (auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id))
--   "Tutors answer assigned questions" UPDATE (same as above)

-- ----- course_questions (course-specific Q&A) -----
-- SELECT: own (student), course tutor, or admin
CREATE POLICY "cq_select_student" ON course_questions
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "cq_select_tutor" ON course_questions
  FOR SELECT USING (
    auth.uid() = (SELECT t.user_id FROM tutors t JOIN courses c ON c.tutor_id = t.id WHERE c.id = course_id)
  );
CREATE POLICY "cq_select_admin" ON course_questions
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- INSERT: student enrolled in the course
CREATE POLICY "cq_insert_student" ON course_questions
  FOR INSERT WITH CHECK (
    auth.uid() = student_id
    AND EXISTS (
      SELECT 1 FROM bookings
      WHERE course_id = course_questions.course_id
        AND student_id = auth.uid()
        AND status IN ('confirmed', 'completed')
    )
  );
-- UPDATE: course tutor answers
CREATE POLICY "cq_update_tutor" ON course_questions
  FOR UPDATE USING (
    auth.uid() = (SELECT t.user_id FROM tutors t JOIN courses c ON c.tutor_id = t.id WHERE c.id = course_id)
  );

-- ----- reviews -----
-- SELECT: public (shown on tutor/course pages)
CREATE POLICY "reviews_select_public" ON reviews
  FOR SELECT USING (true);
-- INSERT: student, only for own completed booking, once
CREATE POLICY "reviews_insert_student" ON reviews
  FOR INSERT WITH CHECK (
    auth.uid() = student_id
    AND EXISTS (
      SELECT 1 FROM bookings
      WHERE id = booking_id
        AND student_id = auth.uid()
        AND status = 'completed'
    )
    AND NOT EXISTS (
      SELECT 1 FROM reviews WHERE booking_id = reviews.booking_id
    )
  );
-- UPDATE: own review within 24 hours
CREATE POLICY "reviews_update_student" ON reviews
  FOR UPDATE USING (
    auth.uid() = student_id
    AND created_at > now() - interval '24 hours'
  );

-- ----- wishlist_items -----
-- SELECT/INSERT/DELETE: own only
CREATE POLICY "wishlist_select_own" ON wishlist_items
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "wishlist_insert_own" ON wishlist_items
  FOR INSERT WITH CHECK (auth.uid() = student_id);
CREATE POLICY "wishlist_delete_own" ON wishlist_items
  FOR DELETE USING (auth.uid() = student_id);

-- ----- user_settings -----
-- SELECT/INSERT/UPDATE: own only
CREATE POLICY "us_select_own" ON user_settings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "us_insert_own" ON user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "us_update_own" ON user_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- ----- certificates -----
-- SELECT: own or admin
CREATE POLICY "cert_select_own" ON certificates
  FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "cert_select_admin" ON certificates
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- ALL: admin only
CREATE POLICY "cert_manage_admin" ON certificates
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- ----- notifications -----
-- Existing policies from 002_rls_policies.sql are kept:
--   "Users read own notifications"    SELECT (auth.uid() = user_id)
--   "Users update own notifications"  UPDATE (auth.uid() = user_id)

-- ----- resources -----
-- Existing policies from 004_resources.sql are kept:
--   "Anyone can read active resources" SELECT (is_active = true)
--   "Admins read all resources"        SELECT (auth.jwt() ->> 'role' = 'admin')
--   "Admins insert resources"          INSERT (...)
--   "Admins update resources"          UPDATE (...)
--   "Admins delete resources"          DELETE (...)
