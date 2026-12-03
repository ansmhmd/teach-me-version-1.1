-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutors ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users read own profile" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins read all profiles" ON profiles
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins update any profile" ON profiles
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- Tutors
CREATE POLICY "Public read verified tutors" ON tutors
  FOR SELECT USING (is_verified = true);

CREATE POLICY "Admins read all tutors" ON tutors
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Tutors insert own profile" ON tutors
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tutors update own profile" ON tutors
  FOR UPDATE USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Schedules
CREATE POLICY "Public read tutor schedules" ON schedules
  FOR SELECT USING (true);

CREATE POLICY "Tutors manage own schedules" ON schedules
  FOR ALL USING (
    auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id)
    OR auth.jwt() ->> 'role' = 'admin'
  );

-- Courses
CREATE POLICY "Students read published courses" ON courses
  FOR SELECT USING (true);

CREATE POLICY "Admins manage courses" ON courses
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Bookings
CREATE POLICY "Students read own bookings" ON bookings
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Tutors read own bookings" ON bookings
  FOR SELECT USING (auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id));

CREATE POLICY "Admins read all bookings" ON bookings
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Students create bookings" ON bookings
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Admins update bookings" ON bookings
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- Payments
CREATE POLICY "Students create own payments" ON payments
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students read own payments" ON payments
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Admins read all payments" ON payments
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admins verify payments" ON payments
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- Questions
CREATE POLICY "Students create questions" ON questions
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students read own questions" ON questions
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "Tutors read assigned questions" ON questions
  FOR SELECT USING (auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id));

CREATE POLICY "Tutors answer assigned questions" ON questions
  FOR UPDATE USING (auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id));

-- Notifications
CREATE POLICY "Users read own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);
