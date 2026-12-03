export const DEMO_USERS = {
  'student@demo.com': {
    id: 'demo-student-1',
    email: 'student@demo.com',
    user_metadata: { full_name: 'Ahmed Benali' },
    app_metadata: { provider: 'email' },
  },
  'teacher@demo.com': {
    id: 'demo-teacher-1',
    email: 'teacher@demo.com',
    user_metadata: { full_name: 'Fatima Zohra' },
    app_metadata: { provider: 'email' },
  },
  'admin@demo.com': {
    id: 'demo-admin-1',
    email: 'admin@demo.com',
    user_metadata: { full_name: 'Admin System' },
    app_metadata: { provider: 'email' },
  },
};

export const DEMO_PROFILES = [
  { id: 'p-student-1', user_id: 'demo-student-1', full_name: 'أحمد بن علي', role: 'student', avatar_url: '', created_at: '2026-01-15T10:00:00Z' },
  { id: 'p-teacher-1', user_id: 'demo-teacher-1', full_name: 'فاطمة الزهراء', role: 'teacher', avatar_url: '', created_at: '2026-01-10T08:00:00Z' },
  { id: 'p-admin-1', user_id: 'demo-admin-1', full_name: 'مدير النظام', role: 'admin', avatar_url: '', created_at: '2026-01-01T00:00:00Z' },
];

export const DEMO_TUTORS = [
  { id: 't-1', user_id: 'demo-teacher-1', name: 'Fatima Zohra', name_ar: 'فاطمة الزهراء', bio: 'Expert in mathematics with 10 years of experience', bio_ar: 'خبيرة في الرياضيات مع 10 سنوات من الخبرة', subjects: ['Mathematics', 'Physics'], hourly_rate: 2500, rating: 4.8, review_count: 124, experience_years: 10, languages: ['Arabic', 'French', 'English'], avatar_url: '', video_url: '', is_online: true, is_verified: true, category: 'sciences' },
  { id: 't-2', user_id: 'demo-user-2', name: 'Mohamed Lamine', name_ar: 'محمد الأمين', bio: 'French literature professor', bio_ar: 'أستاذ الأدب الفرنسي', subjects: ['French', 'Arabic'], hourly_rate: 2000, rating: 4.6, review_count: 89, experience_years: 7, languages: ['Arabic', 'French'], avatar_url: '', video_url: '', is_online: false, is_verified: true, category: 'languages' },
  { id: 't-3', user_id: 'demo-user-3', name: 'Sara Mekki', name_ar: 'سارة مكي', bio: 'Computer science engineer and programming teacher', bio_ar: 'مهندسة إعلام آلي ومدرسة برمجة', subjects: ['Programming', 'Algorithms', 'Web Development'], hourly_rate: 3000, rating: 4.9, review_count: 203, experience_years: 5, languages: ['Arabic', 'French', 'English'], avatar_url: '', video_url: '', is_online: true, is_verified: true, category: 'technology' },
];

export const DEMO_COURSES = [
  { id: 'c-1', title: 'Advanced Mathematics BAC 2026', title_ar: 'الرياضيات المتقدمة بكالوريا 2026', description: 'Complete preparation for BAC mathematics exam', description_ar: 'تحضير كامل لامتحان الرياضيات بكالوريا', tutor_id: 't-1', tutor_name: 'Fatima Zohra', date: '2026-07-15', time: '10:00', duration: '2h', price: 1500, seats_left: 8, zoom_url: 'https://zoom.us/j/demo1', category: 'sciences', created_at: '2026-06-01T00:00:00Z' },
  { id: 'c-2', title: 'French Conversation B2', title_ar: 'محادثة فرنسية مستوى B2', description: 'Improve your French speaking skills', description_ar: 'حسّن مهاراتك في التحدث بالفرنسية', tutor_id: 't-2', tutor_name: 'Mohamed Lamine', date: '2026-07-16', time: '14:00', duration: '1.5h', price: 1200, seats_left: 5, zoom_url: 'https://zoom.us/j/demo2', category: 'languages', created_at: '2026-06-02T00:00:00Z' },
  { id: 'c-3', title: 'Web Development with React', title_ar: 'تطوير الويب باستخدام React', description: 'Build modern web applications', description_ar: 'بناء تطبيقات ويب حديثة', tutor_id: 't-3', tutor_name: 'Sara Mekki', date: '2026-07-17', time: '09:00', duration: '3h', price: 2500, seats_left: 3, zoom_url: 'https://zoom.us/j/demo3', category: 'technology', created_at: '2026-06-03T00:00:00Z' },
  { id: 'c-4', title: 'Physics Fundamentals', title_ar: 'أساسيات الفيزياء', description: 'Core concepts in physics for high school', description_ar: 'المفاهيم الأساسية في الفيزياء للثانوية', tutor_id: 't-1', tutor_name: 'Fatima Zohra', date: '2026-07-18', time: '11:00', duration: '2h', price: 1300, seats_left: 12, zoom_url: 'https://zoom.us/j/demo4', category: 'sciences', created_at: '2026-06-04T00:00:00Z' },
];

export const DEMO_BOOKINGS = [
  { id: 'b-1', student_id: 'demo-student-1', tutor_id: 't-1', course_id: 'c-1', date: '2026-07-15', start_time: '10:00', duration_minutes: 120, status: 'confirmed', total_price: 1500, notes: '', zoom_url: 'https://zoom.us/j/demo1', created_at: '2026-06-20T00:00:00Z' },
  { id: 'b-2', student_id: 'demo-student-1', tutor_id: 't-3', course_id: 'c-3', date: '2026-07-17', start_time: '09:00', duration_minutes: 180, status: 'pending', total_price: 2500, notes: 'Need laptop', zoom_url: 'https://zoom.us/j/demo3', created_at: '2026-06-22T00:00:00Z' },
];

export const DEMO_PAYMENTS = [
  { id: 'pay-1', booking_id: 'b-1', student_id: 'demo-student-1', amount: 1500, method: 'baridimob', transaction_id: 'TRX001', receipt_url: '', status: 'approved', created_at: '2026-06-21T00:00:00Z' },
  { id: 'pay-2', booking_id: 'b-2', student_id: 'demo-student-1', amount: 2500, method: 'ccp', transaction_id: '', receipt_url: '', status: 'pending', created_at: '2026-06-23T00:00:00Z' },
];

export const DEMO_QUESTIONS = [
  { id: 'q-1', student_id: 'demo-student-1', tutor_id: 't-1', subject: 'Mathematics', question: 'How do I solve integration by parts?', answer: 'Use the formula ∫u dv = uv - ∫v du. Choose u and dv wisely.', is_answered: true, created_at: '2026-06-18T00:00:00Z', answered_at: '2026-06-18T12:00:00Z' },
  { id: 'q-2', student_id: 'demo-student-1', tutor_id: 't-3', subject: 'React', question: 'What is useState hook?', answer: '', is_answered: false, created_at: '2026-06-25T00:00:00Z', answered_at: '' },
];

export const DEMO_NOTIFICATIONS: any[] = [
  { id: 'n-1', user_id: 'demo-student-1', title: 'Booking Confirmed', title_ar: 'تم تأكيد الحجز', message: 'Your session with Fatima is confirmed for July 15', message_ar: 'تم تأكيد جلستك مع فاطمة في 15 يوليو', type: 'booking', read: false, created_at: '2026-06-20T10:00:00Z' },
  { id: 'n-2', user_id: 'demo-student-1', title: 'Payment Approved', title_ar: 'تم قبول الدفع', message: 'Your payment of 1500 DZD has been approved', message_ar: 'تم قبول دفعتك بقيمة 1500 دينار', type: 'payment', read: false, created_at: '2026-06-21T14:00:00Z' },
  { id: 'n-3', user_id: 'demo-student-1', title: 'New Course Available', title_ar: 'دورة جديدة متاحة', message: 'Check out the new Web Development course', message_ar: 'تفقد دورة تطوير الويب الجديدة', type: 'course', read: true, created_at: '2026-06-19T08:00:00Z' },
];

export const DEMO_SCHEDULES = [
  { id: 's-1', tutor_id: 't-1', day_of_week: 1, start_time: '09:00', end_time: '12:00', is_available: true },
  { id: 's-2', tutor_id: 't-1', day_of_week: 3, start_time: '14:00', end_time: '17:00', is_available: true },
  { id: 's-3', tutor_id: 't-2', day_of_week: 2, start_time: '10:00', end_time: '13:00', is_available: true },
  { id: 's-4', tutor_id: 't-3', day_of_week: 4, start_time: '09:00', end_time: '16:00', is_available: true },
];
