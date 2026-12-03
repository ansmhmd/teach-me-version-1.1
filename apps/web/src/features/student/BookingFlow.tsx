import { useState, useEffect } from 'react';
import { Calendar, Clock, DollarSign, Plus, X, AlertCircle, BookOpen, User, Star } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Input, Select } from '../../shared/components/ui';
import { ReviewForm } from '../reviews/ReviewForm';
import type { Booking, Tutor, Course, Review } from '../../shared/types';

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-600', confirmed: 'bg-green-50 text-green-600',
  cancelled: 'bg-red-50 text-red-600', completed: 'bg-blue-50 text-blue-600',
};

export default function BookingFlow() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ tutor_id: '', course_id: '', date: '', start_time: '', duration_minutes: 60 });
  const [submitting, setSubmitting] = useState(false);
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());

  useEffect(() => { Promise.all([fetchBookings(), fetchTutors(), fetchCourses()]); }, []);

  function fetchBookings() {
    return api.get<{ data: Booking[] }>('/bookings')
      .then(res => { setBookings(res.data || []); setError(''); })
      .catch(err => setError(err?.message || 'Failed to load bookings'));
  }

  function fetchTutors() {
    return api.get<{ data: Tutor[] }>('/tutors')
      .then(res => setTutors(res.data))
      .catch(() => {});
  }

  function fetchCourses() {
    return api.get<{ data: Course[] }>('/courses')
      .then(res => setCourses(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  function getTutorName(tutorId?: string) {
    if (!tutorId) return 'Tutor';
    const tutor = tutors.find(t => t.id === tutorId);
    return tutor?.name || 'Tutor';
  }

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/bookings', form);
      setShowForm(false);
      setForm({ tutor_id: '', course_id: '', date: '', start_time: '', duration_minutes: 60 });
      fetchBookings();
    } catch (err: any) { setError(err?.message || 'Booking failed'); } finally { setSubmitting(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">My Bookings</h2>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-xl hover:bg-primary-700 transition-all"><Plus className="w-4 h-4" /> Book</button>
      </div>

      {error && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4"><h3 className="font-semibold text-gray-900">New Booking</h3><button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400" /></button></div>
            <form onSubmit={handleBook} className="space-y-3">
              <Select label="Tutor" value={form.tutor_id} onChange={e => setForm(f => ({ ...f, tutor_id: e.target.value }))} required>
                <option value="">Select a tutor...</option>
                {tutors.map(t => <option key={t.id} value={t.id}>{t.name} — {t.subjects?.join(', ')}</option>)}
              </Select>
              <Select label="Course" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}>
                <option value="">No specific course</option>
                {courses.filter(c => !form.tutor_id || c.tutor_id === form.tutor_id).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
              <Input type="date" label="Date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
              <Input type="time" label="Start time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} required />
              <Input type="number" label="Duration (minutes)" placeholder="60" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: +e.target.value }))} required min={30} />
              <button type="submit" disabled={submitting} className="w-full py-2.5 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 disabled:opacity-50 text-sm">{submitting ? 'Submitting...' : 'Confirm Booking'}</button>
            </form>
          </div>
        </div>
      )}

      {loading && <div className="text-center py-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /><p className="text-gray-400 text-sm mt-3">Loading bookings...</p></div>}
      {!loading && !error && bookings.length === 0 && (
        <div className="text-center py-12"><BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500 text-sm">No bookings yet. Click "Book" to get started!</p></div>
      )}
      {!loading && bookings.length > 0 && (
        <div className="space-y-3">
          {bookings.map(b => {
            const alreadyReviewed = reviewed.has(b.id);
            return (
              <div key={b.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2"><User className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-900">{getTutorName(b.tutor_id)}</span></div>
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-900">{b.date}</span></div>
                    <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">{b.start_time} · {b.duration_minutes}min</span></div>
                    <div className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400" /><span className="text-sm text-gray-500">{b.total_price} DZD</span></div>
                  </div>
                  <span className={`text-xs px-3 py-1 rounded-full font-medium ${statusStyles[b.status] || 'bg-gray-50 text-gray-600'}`}>{b.status}</span>
                </div>
                {b.status === 'completed' && !alreadyReviewed && (
                  <div className="mt-4">
                    <ReviewForm bookingId={b.id} tutorName={getTutorName(b.tutor_id)} onSuccess={() => setReviewed(prev => new Set(prev).add(b.id))} />
                  </div>
                )}
                {b.status === 'completed' && alreadyReviewed && (
                  <div className="mt-3 flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-xl">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> Review submitted
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
