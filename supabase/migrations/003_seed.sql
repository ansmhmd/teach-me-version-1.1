-- Seed data for development
-- Run after schema + RLS policies are applied

-- Demo profiles (assumes auth.users exist with matching IDs)
INSERT INTO profiles (user_id, full_name, role) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Alex Student', 'student'),
  ('00000000-0000-0000-0000-000000000002', 'Dr. Sarah Johnson', 'teacher'),
  ('00000000-0000-0000-0000-000000000003', 'Admin User', 'admin')
ON CONFLICT (user_id) DO NOTHING;

-- Demo tutors
INSERT INTO tutors (id, user_id, name, name_ar, bio, subjects, hourly_rate, rating, review_count, experience_years, languages, is_verified, category) VALUES
  ('t1000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000002',
   'Dr. Sarah Johnson', 'د. سارة جونسون',
   'PhD in Mathematics from MIT. 8+ years teaching experience.',
   ARRAY['Mathematics', 'Physics'], 45, 4.9, 127, 8, ARRAY['English', 'Arabic'], true, 'school'),
  ('t1000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000002',
   'Prof. Michael Chen', 'البروفيسور مايكل تشين',
   'Former Stanford professor with 12+ years experience.',
   ARRAY['Physics', 'Calculus'], 55, 4.9, 156, 12, ARRAY['English', 'Mandarin'], true, 'university')
ON CONFLICT (id) DO NOTHING;

-- Schedule slots
INSERT INTO schedules (tutor_id, day_of_week, start_time, end_time) VALUES
  ((SELECT id FROM tutors LIMIT 1), 1, '09:00', '12:00'),
  ((SELECT id FROM tutors LIMIT 1), 3, '14:00', '18:00'),
  ((SELECT id FROM tutors LIMIT 1), 5, '10:00', '15:00');

-- Demo courses
INSERT INTO courses (title, title_ar, description, tutor_id, date, time, duration, price, zoom_url, category) VALUES
  ('BAC Math Prep', 'التحضير لبكالوريا رياضيات',
   'Intensive preparation for BAC Mathematics exam. Covers all major topics.',
   (SELECT id FROM tutors LIMIT 1),
   CURRENT_DATE + INTERVAL '7 days', '14:00', '2 hours', 1500,
   'https://zoom.us/j/demo1', 'school'),
  ('IELTS Advanced', 'IELTS متقدم',
   'Advanced IELTS preparation with focus on writing and speaking.',
   (SELECT id FROM tutors OFFSET 1 LIMIT 1),
   CURRENT_DATE + INTERVAL '10 days', '10:00', '90 minutes', 2000,
   'https://zoom.us/j/demo2', 'languages');

-- Demo notifications
INSERT INTO notifications (user_id, title, title_ar, message, type) VALUES
  ('00000000-0000-0000-0000-000000000001',
   'Welcome to Teach Me!', 'مرحباً بك في Teach Me!',
   'Start by browsing subjects and booking your first session.',
   'general');
