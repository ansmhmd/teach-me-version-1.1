-- Required by the gin_trgm_ops search indexes below
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 005_schema_enrichment.sql
-- ENUM types, ALTER existing tables, CREATE new tables, new indexes
-- Applied AFTER 004_resources.sql

-- ============================================================
-- PART 1: ENUM TYPES
-- ============================================================

CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');

CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');

CREATE TYPE payment_method AS ENUM ('ccp', 'baridimob', 'chargily');

CREATE TYPE payment_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TYPE notify_type AS ENUM ('booking', 'payment', 'course', 'system', 'general');

CREATE TYPE material_type AS ENUM ('pdf', 'video', 'audio', 'document', 'link', 'image');

-- ============================================================
-- PART 2: ALTER EXISTING TABLES
-- ============================================================

-- ----- profiles -----
-- Add phone, bio, language to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'fr',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Switch role from TEXT CHECK to user_role ENUM
-- The old CHECK compares text values, so it must be dropped BEFORE the type change.
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ALTER COLUMN role DROP DEFAULT;
ALTER TABLE profiles ALTER COLUMN role TYPE user_role USING role::text::user_role;
ALTER TABLE profiles ALTER COLUMN role SET DEFAULT 'student';

-- Ensure user_id is UNIQUE (already in 001; ADD CONSTRAINT has no IF NOT EXISTS in Postgres)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_user_id_key' AND conrelid = 'public.profiles'::regclass
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_constraint c WHERE c.conrelid = 'public.profiles'::regclass AND c.contype = 'u'
      AND c.conkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid='public.profiles'::regclass AND attname='user_id')]
  ) THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- ----- tutors -----
ALTER TABLE tutors
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Ensure user_id is UNIQUE
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tutors_user_id_key') THEN
    ALTER TABLE tutors ADD CONSTRAINT tutors_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- ----- courses -----
ALTER TABLE courses
  ADD COLUMN IF NOT EXISTS max_students SMALLINT NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Backfill max_students from existing seats_left
UPDATE courses SET max_students = seats_left WHERE max_students = 20 AND seats_left != 20;

-- ----- bookings -----
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Switch status from TEXT CHECK to booking_status ENUM (drop the text CHECK first)
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings
  ALTER COLUMN status DROP DEFAULT;
ALTER TABLE bookings
  ALTER COLUMN status TYPE booking_status USING status::text::booking_status;
ALTER TABLE bookings
  ALTER COLUMN status SET DEFAULT 'pending';
ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_status_check;

-- ----- payments -----
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Deduplicate before adding UNIQUE: keep the latest payment per booking
DELETE FROM payments p1 USING (
  SELECT booking_id, MAX(created_at) AS max_created
  FROM payments
  GROUP BY booking_id
  HAVING COUNT(*) > 1
) p2
WHERE p1.booking_id = p2.booking_id
  AND p1.created_at < p2.max_created;

-- Enforce 1:1 with UNIQUE on booking_id
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_booking_id_key') THEN
    ALTER TABLE payments ADD CONSTRAINT payments_booking_id_key UNIQUE (booking_id);
  END IF;
END $$;

-- Switch method/status from TEXT CHECK to ENUM (drop the text CHECKs first)
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_method_check;
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE payments ALTER COLUMN status DROP DEFAULT;
ALTER TABLE payments
  ALTER COLUMN method TYPE payment_method USING method::text::payment_method;
ALTER TABLE payments
  DROP CONSTRAINT IF EXISTS payments_method_check;

-- Switch status to payment_status ENUM
ALTER TABLE payments
  ALTER COLUMN status TYPE payment_status USING status::text::payment_status;
ALTER TABLE payments
  ALTER COLUMN status SET DEFAULT 'pending';
ALTER TABLE payments
  DROP CONSTRAINT IF EXISTS payments_status_check;

-- ----- notifications -----
ALTER TABLE notifications ALTER COLUMN type DROP DEFAULT;
ALTER TABLE notifications
  ALTER COLUMN type TYPE notify_type USING type::text::notify_type;
ALTER TABLE notifications ALTER COLUMN type SET DEFAULT 'general';

-- ============================================================
-- PART 3: NEW TABLES
-- ============================================================

-- ----- course_sections (ordered syllabus) -----
CREATE TABLE IF NOT EXISTS course_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ar TEXT NOT NULL DEFAULT '',
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----- course_materials (files/resources within a section) -----
CREATE TABLE IF NOT EXISTS course_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES course_sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type material_type NOT NULL,
  storage_path TEXT NOT NULL,
  file_url TEXT,
  duration_minutes SMALLINT,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_free_preview BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----- course_questions (course-specific Q&A, separate from tutor-only questions) -----
CREATE TABLE IF NOT EXISTS course_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT,
  is_answered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_at TIMESTAMPTZ
);

-- ----- reviews (1:1 with completed bookings) -----
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES tutors(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----- wishlist_items (saved courses per student) -----
CREATE TABLE IF NOT EXISTS wishlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, course_id)
);

-- ----- user_settings (1:1 with auth.users) -----
CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'fr' CHECK (language IN ('ar', 'fr', 'en')),
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  dark_mode BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-create user_settings row when a user first logs in
-- (handled by application code on first profile fetch)

-- ----- certificates (1:1 with completed bookings) -----
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  certificate_url TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- PART 4: NEW INDEXES
-- ============================================================

-- Tutors
CREATE INDEX IF NOT EXISTS idx_tutors_featured ON tutors(featured) WHERE featured = true;
CREATE INDEX IF NOT EXISTS idx_tutors_search ON tutors USING gin (name gin_trgm_ops);

-- Courses
CREATE INDEX IF NOT EXISTS idx_courses_tutor ON courses(tutor_id);
CREATE INDEX IF NOT EXISTS idx_courses_published_category ON courses(is_published, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_courses_search ON courses USING gin (title gin_trgm_ops);

-- Course sections
CREATE INDEX IF NOT EXISTS idx_cs_course_order ON course_sections(course_id, sort_order);

-- Course materials
CREATE INDEX IF NOT EXISTS idx_cm_section ON course_materials(section_id, sort_order);

-- Bookings
CREATE INDEX IF NOT EXISTS idx_bookings_student ON bookings(student_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_tutor ON bookings(tutor_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_course ON bookings(course_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(tutor_id, date);

-- Payments
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Questions (tutor-only)
CREATE INDEX IF NOT EXISTS idx_q_tutor ON questions(tutor_id, is_answered);
CREATE INDEX IF NOT EXISTS idx_q_student ON questions(student_id);

-- Course questions
CREATE INDEX IF NOT EXISTS idx_cq_course ON course_questions(course_id, is_answered);
CREATE INDEX IF NOT EXISTS idx_cq_student ON course_questions(student_id);

-- Reviews
CREATE INDEX IF NOT EXISTS idx_reviews_tutor ON reviews(tutor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_course ON reviews(course_id);

-- Wishlist
CREATE INDEX IF NOT EXISTS idx_wishlist_student ON wishlist_items(student_id);

-- Certificates
CREATE INDEX IF NOT EXISTS idx_cert_student ON certificates(student_id);

-- Notifications (replace existing with composite)
DROP INDEX IF EXISTS idx_notifications_user;
DROP INDEX IF EXISTS idx_notifications_read;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read) WHERE read = false;

-- ============================================================
-- PART 5: AUTO-UPDATE TRIGGERS FOR updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY['profiles', 'tutors', 'courses', 'bookings', 'payments', 'user_settings'])
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgname = 'trg_' || tbl || '_updated_at'
        AND tgrelid = tbl::regclass
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()',
        tbl, tbl
      );
    END IF;
  END LOOP;
END;
$$;

-- ============================================================
-- DOWN: Reverse migration (documentation only — not auto-executed)
-- ============================================================
-- DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
-- ... (repeat for all trigger tables)
-- DROP TABLE IF EXISTS certificates, user_settings, wishlist_items, reviews, course_questions, course_materials, course_sections CASCADE;
-- ALTER TABLE notifications ALTER COLUMN type TYPE TEXT;
-- ALTER TABLE payments ALTER COLUMN status TYPE TEXT; ALTER TABLE payments ALTER COLUMN method TYPE TEXT; DROP CONSTRAINT payments_booking_id_key;
-- ALTER TABLE bookings ALTER COLUMN status TYPE TEXT;
-- ALTER TABLE profiles ALTER COLUMN role TYPE TEXT;
-- DROP TYPE IF EXISTS material_type, notify_type, payment_status, payment_method, booking_status, user_role CASCADE;
