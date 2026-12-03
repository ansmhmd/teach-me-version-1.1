-- 007_seed_update.sql
-- Seed data for new tables + updated demo profiles
-- Applied AFTER 006_rls_policies_v2.sql
-- Requires demo users in auth.users with matching IDs

-- ============================================================
-- Demo user_settings
-- ============================================================
INSERT INTO user_settings (user_id, language, notifications_enabled, dark_mode) VALUES
  ('00000000-0000-0000-0000-000000000001', 'fr', true, false),
  ('00000000-0000-0000-0000-000000000002', 'ar', true, false),
  ('00000000-0000-0000-0000-000000000003', 'fr', false, true)
ON CONFLICT (user_id) DO NOTHING;

-- ============================================================
-- Demo course_sections + course_materials
-- ============================================================
-- Sections for course 'BAC Math Prep' (first course)
INSERT INTO course_sections (id, course_id, title, title_ar, sort_order)
VALUES
  ('sec-00000001-0000-0000-0000-000000000001',
   (SELECT id FROM courses LIMIT 1),
   'Introduction & Algebra', 'مقدمة والجبر', 1),
  ('sec-00000001-0000-0000-0000-000000000002',
   (SELECT id FROM courses LIMIT 1),
   'Functions & Graphs', 'الدوال والرسوم البيانية', 2),
  ('sec-00000001-0000-0000-0000-000000000003',
   (SELECT id FROM courses LIMIT 1),
   'Practice Exam', 'امتحان تطبيقي', 3)
ON CONFLICT (id) DO NOTHING;

-- Materials for section 1
INSERT INTO course_materials (section_id, title, type, storage_path, sort_order, is_free_preview) VALUES
  ((SELECT id FROM course_sections WHERE sort_order = 1 LIMIT 1),
   'Algebra Basics PDF', 'pdf', 'courses/math/algebra_basics.pdf', 1, true),
  ((SELECT id FROM course_sections WHERE sort_order = 1 LIMIT 1),
   'Solving Equations Video', 'video', 'courses/math/solving_eq.mp4', 2, false)
ON CONFLICT DO NOTHING;

-- Materials for section 2
INSERT INTO course_materials (section_id, title, type, storage_path, sort_order, is_free_preview) VALUES
  ((SELECT id FROM course_sections WHERE sort_order = 2 LIMIT 1),
   'Function Types Reference', 'pdf', 'courses/math/functions_ref.pdf', 1, false),
  ((SELECT id FROM course_sections WHERE sort_order = 2 LIMIT 1),
   'Graphing Exercise', 'document', 'courses/math/graphing_ex.docx', 2, false)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Demo course_questions
-- ============================================================
INSERT INTO course_questions (course_id, student_id, question, answer, is_answered, created_at, answered_at) VALUES
  ((SELECT id FROM courses LIMIT 1),
   '00000000-0000-0000-0000-000000000001',
   'How do I solve quadratic equations with complex roots?',
   'Use the quadratic formula: x = (-b ± √(b²-4ac)) / 2a. When discriminant is negative, the roots are complex conjugates.',
   true,
   now() - interval '2 days',
   now() - interval '1 day'),
  ((SELECT id FROM courses LIMIT 1),
   '00000000-0000-0000-0000-000000000001',
   'Will we cover logarithmic functions in this course?',
   NULL,
   false,
   now() - interval '1 hour',
   NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Demo reviews
-- ============================================================
INSERT INTO reviews (booking_id, student_id, tutor_id, course_id, rating, comment) VALUES
  ((SELECT id FROM bookings WHERE status = 'completed' LIMIT 1),
   '00000000-0000-0000-0000-000000000001',
   (SELECT tutor_id FROM bookings WHERE status = 'completed' LIMIT 1),
   (SELECT course_id FROM bookings WHERE status = 'completed' LIMIT 1),
   5,
   'Excellent session! Very clear explanations.')
ON CONFLICT (booking_id) DO NOTHING;

-- ============================================================
-- Demo wishlist_items
-- ============================================================
INSERT INTO wishlist_items (student_id, course_id) VALUES
  ('00000000-0000-0000-0000-000000000001',
   (SELECT id FROM courses OFFSET 1 LIMIT 1))
ON CONFLICT (student_id, course_id) DO NOTHING;

-- ============================================================
-- Update tutor ratings (trigger simulation for seed)
-- ============================================================
UPDATE tutors t SET
  rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1)::real FROM reviews WHERE tutor_id = t.id), 0),
  review_count = COALESCE((SELECT COUNT(*) FROM reviews WHERE tutor_id = t.id), 0)
WHERE EXISTS (SELECT 1 FROM reviews WHERE tutor_id = t.id);
