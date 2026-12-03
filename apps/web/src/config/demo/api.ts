import { DEMO_TUTORS, DEMO_COURSES, DEMO_BOOKINGS, DEMO_PAYMENTS, DEMO_QUESTIONS, DEMO_NOTIFICATIONS, DEMO_SCHEDULES, DEMO_PROFILES } from './data';

function clone<T>(obj: T): T { return JSON.parse(JSON.stringify(obj)); }

const registeredRoles: Record<string, string> = {};

let demoState = {
  tutors: clone(DEMO_TUTORS),
  courses: clone(DEMO_COURSES),
  bookings: clone(DEMO_BOOKINGS),
  payments: clone(DEMO_PAYMENTS),
  questions: clone(DEMO_QUESTIONS),
  notifications: clone(DEMO_NOTIFICATIONS),
  schedules: clone(DEMO_SCHEDULES),
  profiles: clone(DEMO_PROFILES),
  carts: [] as { id: string; user_id: string }[],
  cartItems: [] as any[],
};

export function resetDemoState() {
  demoState = {
    tutors: clone(DEMO_TUTORS),
    courses: clone(DEMO_COURSES),
    bookings: clone(DEMO_BOOKINGS),
    payments: clone(DEMO_PAYMENTS),
    questions: clone(DEMO_QUESTIONS),
    notifications: clone(DEMO_NOTIFICATIONS),
    schedules: clone(DEMO_SCHEDULES),
    profiles: clone(DEMO_PROFILES),
    carts: [] as { id: string; user_id: string }[],
    cartItems: [] as any[],
  };
}

export async function mockApiRequest<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const userId = token?.replace('Bearer demo_token_', '') || 'demo-student-1';

  await new Promise(r => setTimeout(r, 200));

  const notFound = () => { throw { status: 404, message: 'Not found' }; };

  function getRoleForUser(uid: string) {
    if (registeredRoles[uid]) return registeredRoles[uid];
    if (uid === 'demo-admin-1') return 'admin';
    if (uid === 'demo-teacher-1') return 'teacher';
    return 'student';
  }

  if (method === 'GET') {
    if (path === '/users/profile') {
      const role = getRoleForUser(userId);
      return { id: userId, user_id: userId, full_name: userId === 'demo-admin-1' ? 'مدير النظام' : userId === 'demo-teacher-1' ? 'فاطمة الزهراء' : 'أحمد بن علي', role, avatar_url: '', created_at: '2026-01-15T10:00:00Z' } as any;
    }

    const [basePath, queryString] = path.split('?');
    const params = new URLSearchParams(queryString || '');
    const search = (params.get('search') || '').toLowerCase();

    if (basePath === '/tutors') return handleTutorsList(search);
    if (basePath.match(/^\/tutors\/(?!search)/)) {
      const id = basePath.replace('/tutors/', '');
      const t = demoState.tutors.find(t => t.id === id);
      if (!t) notFound();
      return { ...t, schedules: demoState.schedules.filter(s => s.tutor_id === id) } as any;
    }
    if (basePath === '/courses') {
      let filtered = demoState.courses;
      if (search) filtered = filtered.filter(c => c.title.toLowerCase().includes(search) || c.title_ar.includes(search) || c.category.toLowerCase().includes(search));
      const category = params.get('category');
      if (category) filtered = filtered.filter(c => c.category === category);
      return { data: filtered, meta: { total: filtered.length, limit: 10, hasNextPage: false } } as any;
    }
    if (basePath.startsWith('/courses/')) { const c = demoState.courses.find(c => c.id === basePath.replace('/courses/', '')); if (!c) notFound(); return c as any; }
    if (basePath === '/bookings') return { data: demoState.bookings.filter(b => b.student_id === userId || b.tutor_id === userId.replace('demo-', 't-')), meta: { total: demoState.bookings.length, limit: 20, hasNextPage: false } } as any;
    if (basePath === '/bookings/stats') return {
      total: demoState.bookings.filter(b => b.student_id === userId).length,
      completed: demoState.bookings.filter(b => b.student_id === userId && b.status === 'completed').length,
      totalHours: 24, upcoming: 3, confirmed: 4, pending: 2, cancelled: 1,
      totalSpent: 14500, completedDates: ['2026-01-20', '2026-01-22', '2026-01-24', '2026-01-27'],
    } as any;
    if (basePath === '/payments') return { data: demoState.payments.filter(p => p.student_id === userId), meta: { total: demoState.payments.length, limit: 20, hasNextPage: false } } as any;
    if (basePath === '/payments/mine') return {
      data: demoState.payments.filter(p => p.student_id === userId).map(p => ({
        ...p,
        bookings: {
          date: '2026-01-20', start_time: '18:00', duration_minutes: 60, status: 'completed',
          courses: null, tutors: { name: 'فاطمة الزهراء', subjects: ['Math', 'Physics'], hourly_rate: 1500 },
        },
      })),
      meta: { total: demoState.payments.filter(p => p.student_id === userId).length, limit: 50, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
    } as any;
    if (basePath.match(/^\/payments\/[\w-]+\/receipt$/)) return { receipt_html: '<!DOCTYPE html><html><body><div style="font-family:Arial;padding:40px;max-width:640px;margin:auto"><h1>Payment Receipt</h1><p>Teach Me Platform (demo receipt)</p><hr><p><b>Student:</b> Student</p><p><b>Method:</b> CCP</p><p><b>Amount:</b> 2,000 DZD</p></div></body></html>' } as any;
    if (basePath === '/tutors/me/stats') return {
      profile: { id: 't-demo', name: 'فاطمة الزهراء', rating: 4.8, review_count: 12, hourly_rate: 1500, is_verified: true },
      earnings: 96000, hoursTaught: 64, totalBookings: 18, completedBookings: 16, upcomingSessions: 2,
      avgRating: 4.8, reviewCount: 12,
      recentReviews: [{ id: 'r1', rating: 5, comment: 'Excellent teacher!', created_at: '2026-01-25T10:00:00Z', profiles: { full_name: 'أحمد بن علي' } }],
      students: [{ user_id: 'demo-student-1', full_name: 'أحمد بن علي' }],
    } as any;
    if (basePath === '/questions') {
      const isTeacher = userId === 'demo-teacher-1';
      return { data: isTeacher ? demoState.questions : demoState.questions.filter(q => q.student_id === userId), meta: { total: demoState.questions.length, limit: 20, hasNextPage: false } } as any;
    }
    if (basePath === '/notifications') return { data: demoState.notifications.filter(n => n.user_id === userId), meta: { total: demoState.notifications.length, limit: 20, hasNextPage: false } } as any;
    if (basePath === '/cart') return cartResponse(userId) as any;
    if (basePath === '/referrals/me') return {
      code: 'TME' + userId.replace('demo-', '').toUpperCase().slice(0, 5),
      totalReferrals: 3, rewarded: 1, pending: 2,
      data: [
        { id: 'r1', status: 'rewarded', created_at: '2026-01-18T10:00:00Z', referred_user_id: 'u1', referred_full_name: 'محمد الأمين' },
        { id: 'r2', status: 'pending', created_at: '2026-01-25T14:30:00Z', referred_user_id: 'u2', referred_full_name: 'فاطمة بن عودة' },
        { id: 'r3', status: 'pending', created_at: '2026-01-28T09:15:00Z', referred_user_id: 'u3', referred_full_name: 'يوسف حداد' },
      ],
    } as any;
    if (basePath === '/referrals/claim') return { message: 'Referral code applied' } as any;
    if (basePath.startsWith('/admin/')) return handleAdminGet(basePath.replace('/admin/', ''), userId);
  }

  if (method === 'POST') {
    if (path === '/auth/login') {
      return { user: { id: userId }, session: { access_token: 'demo_token_' + userId } } as any;
    }
    if (path === '/auth/register') {
      return { user: { id: userId }, session: { access_token: 'demo_token_' + userId } } as any;
    }
    if (path === '/auth/forgot-password') {
      return { message: 'If an account with that email exists, a reset link has been sent.' } as any;
    }
    if (path === '/auth/reset-password') {
      return { message: 'Password reset successfully. All sessions have been invalidated.' } as any;
    }
    if (path === '/auth/change-password') {
      return { message: 'Password changed. All sessions invalidated.' } as any;
    }
    if (path === '/bookings') { const b = { ...(body as any), id: `b-${Date.now()}`, student_id: userId, status: 'pending', created_at: new Date().toISOString() }; demoState.bookings.push(b); return b as any; }
    if (path === '/payments') { const p = { ...(body as any), id: `pay-${Date.now()}`, student_id: userId, status: 'pending', created_at: new Date().toISOString() }; demoState.payments.push(p); return p as any; }
    if (path === '/questions') { const q = { ...(body as any), id: `q-${Date.now()}`, student_id: userId, is_answered: false, created_at: new Date().toISOString() }; demoState.questions.push(q); return q as any; }
    if (path === '/cart/items') {
      const { course_id, quantity } = (body || {}) as any;
      const course = demoState.courses.find(c => c.id === course_id);
      if (!course) notFound();
      let cart = demoState.carts.find(c => c.user_id === userId);
      if (!cart) { cart = { id: `cart-${userId}`, user_id: userId }; demoState.carts.push(cart); }
      const existing = demoState.cartItems.find(i => i.cart_id === cart.id && i.course_id === course_id);
      if (existing) {
        existing.quantity = quantity || existing.quantity;
      } else {
        demoState.cartItems.push({
          id: `ci-${Date.now()}`,
          cart_id: cart.id,
          course_id,
          tutor_id: course!.tutor_id,
          unit_price: Number(course!.price) || 0,
          quantity: quantity || 1,
          created_at: new Date().toISOString(),
        });
      }
      return cartResponse(userId) as any;
    }
    if (path === '/cart/checkout') {
      const cart = demoState.carts.find(c => c.user_id === userId);
      const items = cart ? demoState.cartItems.filter(i => i.cart_id === cart.id) : [];
      if (items.length === 0) return { error: 'Cart is empty' } as any;
      const { payment_method } = (body || {}) as any;
      const bookingIds: string[] = [];
      const paymentIds: string[] = [];
      items.forEach(item => {
        const booking = { id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, student_id: userId, tutor_id: item.tutor_id, course_id: item.course_id, date: '2026-02-02', start_time: '18:00', duration_minutes: 60, total_price: Number(item.unit_price) * item.quantity, status: 'pending', notes: '', zoom_url: '', created_at: new Date().toISOString() };
        demoState.bookings.push(booking);
        bookingIds.push(booking.id);
        const payment = { id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, booking_id: booking.id, student_id: userId, amount: booking.total_price, method: payment_method || 'ccp', transaction_id: '', receipt_url: '', status: 'pending', created_at: new Date().toISOString() };
        demoState.payments.push(payment);
        paymentIds.push(payment.id);
      });
      demoState.cartItems = demoState.cartItems.filter(i => i.cart_id !== cart?.id);
      const total = items.reduce((sum, i) => sum + Number(i.unit_price) * (i.quantity || 1), 0);
      return { bookings: bookingIds, payments: paymentIds, total } as any;
    }
  }

  if (method === 'PUT') {
    if (path === '/users/profile') {
      const profile = demoState.profiles.find(p => p.user_id === userId);
      if (profile && body) Object.assign(profile, body);
      return { ...(profile || { id: userId, user_id: userId }), ...(body as any) } as any;
    }
    if (path === '/auth/password') {
      return { ok: true } as any;
    }
    if (path.includes('/read')) {
      if (path === '/notifications/read-all') { demoState.notifications.forEach(n => { if (n.user_id === userId) n.read = true; }); return { ok: true } as any; }
      const id = path.replace('/notifications/', '').replace('/read', '');
      const n = demoState.notifications.find(n => n.id === id);
      if (n) n.read = true;
      return { ok: true } as any;
    }
    if (path.startsWith('/bookings/')) { const id = path.replace('/bookings/', ''); const b = demoState.bookings.find(b => b.id === id); if (b) Object.assign(b, body); return b as any; }
    if (path.startsWith('/payments/')) { const id = path.replace('/payments/', '').replace('/verify', ''); const p = demoState.payments.find(p => p.id === id); if (p && body) Object.assign(p, body); return p as any; }
    if (path.startsWith('/courses/')) { const id = path.replace('/courses/', ''); const c = demoState.courses.find(c => c.id === id); if (c) Object.assign(c, body); return c as any; }
  }

  if (method === 'DELETE') {
    if (path.startsWith('/cart/items/')) {
      const id = path.replace('/cart/items/', '');
      const cart = demoState.carts.find(c => c.user_id === userId);
      demoState.cartItems = demoState.cartItems.filter(i => !(i.id === id && i.cart_id === cart?.id));
      return cartResponse(userId) as any;
    }
    if (path.startsWith('/courses/')) { const id = path.replace('/courses/', ''); demoState.courses = demoState.courses.filter(c => c.id !== id); return { ok: true } as any; }
    if (path.startsWith('/bookings/')) { const id = path.replace('/bookings/', ''); demoState.bookings = demoState.bookings.filter(b => b.id !== id); return { ok: true } as any; }
  }

  if (method === 'PATCH') {
    if (path.startsWith('/cart/items/')) {
      const id = path.replace('/cart/items/', '');
      const cart = demoState.carts.find(c => c.user_id === userId);
      const item = demoState.cartItems.find(i => i.id === id && i.cart_id === cart?.id);
      if (item && body) Object.assign(item, body);
      return cartResponse(userId) as any;
    }
  }

  return { data: [], meta: { total: 0, limit: 20, hasNextPage: false } } as any;
}

function cartResponse(userId: string) {
  const cart = demoState.carts.find(c => c.user_id === userId);
  const items = cart ? demoState.cartItems.filter(i => i.cart_id === cart.id) : [];
  const rows = items.map(item => {
    const course = demoState.courses.find(c => c.id === item.course_id) || null;
    const tutor = demoState.tutors.find(t => t.id === item.tutor_id) || null;
    return { ...item, courses: course, tutors: tutor };
  });
  return {
    id: cart?.id || null,
    items: rows,
    count: rows.length,
    total: rows.reduce((sum, i) => sum + Number(i.unit_price) * (i.quantity || 1), 0),
  };
}

function handleTutorsList(search: string) {
  let filtered = demoState.tutors;
  if (search) filtered = filtered.filter(t => t.name.toLowerCase().includes(search) || t.name_ar.includes(search) || t.subjects.some(s => s.toLowerCase().includes(search)) || t.category.toLowerCase().includes(search));
  return { data: filtered, meta: { total: filtered.length, limit: 20, hasNextPage: false } } as any;
}

function handleAdminGet(subpath: string, userId: string) {
  if (subpath === 'stats' || subpath === 'dashboard') return {
    totalUsers: 168, totalTutors: demoState.tutors.length, totalCourses: demoState.courses.length,
    totalBookings: demoState.bookings.length, totalRevenue: 384000,
  } as any;
  if (subpath === 'tutors') return { data: demoState.tutors, meta: { total: demoState.tutors.length, limit: 20, hasNextPage: false } } as any;
  if (subpath === 'payments') return { data: demoState.payments, meta: { total: demoState.payments.length, limit: 20, hasNextPage: false } } as any;
  return { data: [], meta: { total: 0, limit: 20, hasNextPage: false } } as any;
}
