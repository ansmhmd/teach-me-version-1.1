import { useState, useEffect } from 'react';
import { Calendar, BookOpen, Clock, AlertCircle, CheckCircle, TrendingUp, Target, Loader2, Wallet, Gauge } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card } from '../../shared/components/ui';
import type { Booking } from '../../shared/types';

interface BookingStats {
  total: number;
  completed: number;
  totalHours: number;
  upcoming: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  totalSpent: number;
  completedDates: string[];
}

export default function StudentHome() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<{ data: Booking[] }>('/bookings?limit=20'),
      api.get<BookingStats>('/bookings/stats'),
    ])
      .then(([b, s]) => { setBookings(b.data || []); setStats(s); })
      .catch(err => setError(err?.message || 'Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>;

  const upcoming = bookings
    .filter(b => b.status === 'confirmed' && new Date(b.date) >= new Date())
    .slice(0, 5);

  const recentActivity = bookings
    .filter(b => b.status === 'completed')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  function computeStreak(dates: string[]): number {
    const uniqueDays = Array.from(new Set(dates.map(d => d.slice(0, 10)))).sort();
    if (uniqueDays.length === 0) return 0;
    const daySet = new Set(uniqueDays);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    if (!daySet.has(fmt(today)) && !daySet.has(fmt(yesterday))) return 0;
    let streak = 0;
    const cursor = daySet.has(fmt(today)) ? today : yesterday;
    while (daySet.has(fmt(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  const streak = computeStreak(stats?.completedDates ?? []);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 sm:p-8 text-white">
        <h2 className="text-2xl sm:text-3xl font-bold">Welcome back!</h2>
        <p className="text-primary-100 mt-2">Continue your learning journey.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary-50 rounded-xl"><BookOpen className="w-5 h-5 text-primary-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.total ?? 0}</p>
              <p className="text-xs text-gray-500">Total Bookings</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-50 rounded-xl"><CheckCircle className="w-5 h-5 text-green-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.completed ?? 0}</p>
              <p className="text-xs text-gray-500">Completed</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-xl"><Clock className="w-5 h-5 text-amber-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalHours ?? 0}</p>
              <p className="text-xs text-gray-500">Hours Studied</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-xl"><Calendar className="w-5 h-5 text-blue-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.upcoming ?? 0}</p>
              <p className="text-xs text-gray-500">Upcoming</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-primary-50 to-violet-50 border-primary-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary-100 rounded-xl"><Target className="w-5 h-5 text-primary-700" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{streak} {streak === 1 ? 'day' : 'days'}</p>
              <p className="text-xs text-gray-500">Learning Streak</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-50 rounded-xl"><Wallet className="w-5 h-5 text-red-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{(stats?.totalSpent ?? 0).toLocaleString()} DZD</p>
              <p className="text-xs text-gray-500">Total Invested</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-50 rounded-xl"><Gauge className="w-5 h-5 text-sky-600" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.completed && stats?.total ? Math.round((stats.completed / stats.total) * 100) : 0}%</p>
              <p className="text-xs text-gray-500">Completion Rate</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-gray-400" />
            <h3 className="font-semibold text-gray-900">Upcoming Sessions</h3>
          </div>
          {upcoming.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">No upcoming sessions. Browse courses to get started!</div>
          ) : (
            <div className="space-y-2">
              {upcoming.map(b => (
                <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{b.date}</p>
                    <p className="text-xs text-gray-500">{b.start_time} · {b.duration_minutes}min</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded-full font-medium">Confirmed</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-gray-400" />
            <h3 className="font-semibold text-gray-900">Recent Activity</h3>
          </div>
          {recentActivity.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-sm">No completed sessions yet</div>
          ) : (
            <div className="space-y-2">
              {recentActivity.map(b => (
                <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{b.date}</p>
                    <p className="text-xs text-gray-500">{b.start_time} · {b.duration_minutes}min</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-full font-medium">Completed</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
