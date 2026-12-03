import { useState, useEffect } from 'react';
import { BookOpen, Calendar, HelpCircle, Loader2, Wallet, Clock, Star, Users, TrendingUp, AlertCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card } from '../../shared/components/ui';
import type { Booking, Question } from '../../shared/types';

interface TutorStatsResponse {
  profile: { id: string; name: string; rating: number; review_count: number; hourly_rate: number; is_verified: boolean };
  earnings: number;
  hoursTaught: number;
  totalBookings: number;
  completedBookings: number;
  upcomingSessions: number;
  avgRating: number;
  reviewCount: number;
  recentReviews: { id: string; rating: number; comment?: string; created_at: string; profiles?: { full_name: string } }[];
  students: { user_id: string; full_name: string; avatar_url?: string }[];
}

export default function TutorDashboard() {
  const [stats, setStats] = useState<TutorStatsResponse | null>(null);
  const [questionsPending, setQuestionsPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<TutorStatsResponse>('/tutors/me/stats'),
      api.get<{ data: Question[] }>('/questions'),
    ])
      .then(([statsRes, questionsRes]) => {
        setStats(statsRes);
        setQuestionsPending(questionsRes.data.filter(q => !q.is_answered).length);
      })
      .catch(err => setError(err?.message || 'Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500 text-sm bg-red-50 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>;

  const cards = [
    { label: 'Total Earnings', value: `${(stats?.earnings ?? 0).toLocaleString()} DZD`, icon: Wallet, color: 'text-green-600 bg-green-50' },
    { label: 'Total Bookings', value: stats?.totalBookings ?? 0, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
    { label: 'Hours Taught', value: stats?.hoursTaught ?? 0, icon: Clock, color: 'text-cyan-600 bg-cyan-50' },
    { label: 'Upcoming Sessions', value: stats?.upcomingSessions ?? 0, icon: Calendar, color: 'text-amber-600 bg-amber-50' },
    { label: 'Avg Rating', value: `${stats?.avgRating?.toFixed(1) ?? '0.0'} ★`, icon: Star, color: 'text-purple-600 bg-purple-50' },
    { label: 'Students', value: stats?.students.length ?? 0, icon: Users, color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-sm text-gray-500 mt-1">{stats?.profile?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-primary-50 text-primary-600">{stats?.profile?.hourly_rate} DZD/hr</span>
          {stats?.profile?.is_verified && <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-green-50 text-green-600">Verified</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map(card => (
          <Card key={card.label} className="p-4">
            <div className={`inline-flex p-2 rounded-lg mb-2 ${card.color}`}><card.icon className="w-4 h-4" /></div>
            <p className="text-lg font-bold text-gray-900 truncate">{card.value}</p>
            <p className="text-xs text-gray-500">{card.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle className="w-4 h-4 text-gray-400" />
            <h3 className="font-semibold text-gray-900">Pending Questions</h3>
            {questionsPending > 0 && <span className="ml-auto text-xs px-2 py-0.5 bg-amber-50 text-amber-600 rounded-full font-medium">{questionsPending}</span>}
          </div>
          {questionsPending === 0 ? (
            <p className="text-center text-gray-400 py-6 text-sm">No questions pending</p>
          ) : (
            <div className="text-center py-6">
              <TrendingUp className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-gray-600 text-sm">{questionsPending} question(s) waiting for your answer in the Session Room</p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-4 h-4 text-gray-400" />
            <h3 className="font-semibold text-gray-900">Recent Reviews</h3>
          </div>
          {!stats?.recentReviews?.length ? (
            <p className="text-center text-gray-400 py-6 text-sm">No reviews yet</p>
          ) : (
            <div className="space-y-3">
              {stats.recentReviews.slice(0, 5).map(r => (
                <div key={r.id} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">{r.profiles?.full_name || 'Student'}</span>
                    <span className="text-xs text-amber-500 font-medium">{'★'.repeat(Math.min(r.rating, 5))}</span>
                  </div>
                  {r.comment && <p className="text-xs text-gray-500 mt-1">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-gray-400" />
          <h3 className="font-semibold text-gray-900">Your Students ({stats?.students.length ?? 0})</h3>
        </div>
        {!stats?.students?.length ? (
          <p className="text-center text-gray-400 py-6 text-sm">No students yet</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.students.map(s => (
              <div key={s.user_id} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white text-sm font-semibold">
                  {(s.full_name || '?').charAt(0).toUpperCase()}
                </div>
                <p className="text-sm font-medium text-gray-800 truncate">{s.full_name}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}