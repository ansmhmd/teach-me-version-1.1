import { useState, useEffect } from 'react';
import { Users, BookOpen, GraduationCap, CreditCard, DollarSign, Loader2, Star, MessageSquare, TrendingUp, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import type { AuditLogEntry } from '../../shared/types';

interface AdminStats {
  totalUsers: number;
  totalTutors: number;
  totalCourses: number;
  totalBookings: number;
  totalRevenue: number;
  pendingTutors?: number;
  openTickets?: number;
  flaggedReviews?: number;
  recentSignups?: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentAudit, setRecentAudit] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<AdminStats>('/admin/stats'),
      api.get<{ data: AuditLogEntry[]; meta: unknown }>('/admin/audit-log?limit=8'),
    ])
      .then(([s, a]) => {
        setStats(s);
        setRecentAudit(a.data ?? []);
      })
      .catch(err => setError(err?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="p-6 text-center text-red-500">{error}</div>;
  if (!stats) return <div className="p-6 text-center text-gray-400">No data available</div>;

  const cards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Tutors', value: stats.totalTutors, icon: GraduationCap, color: 'text-purple-600 bg-purple-50' },
    { label: 'Total Courses', value: stats.totalCourses, icon: BookOpen, color: 'text-green-600 bg-green-50' },
    { label: 'Total Bookings', value: stats.totalBookings, icon: CreditCard, color: 'text-amber-600 bg-amber-50' },
    { label: 'Total Revenue', value: `${stats.totalRevenue.toLocaleString()} DZD`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
  ];

  const alertCards = [
    stats.pendingTutors ? { label: 'Pending Tutors', value: stats.pendingTutors, icon: GraduationCap, color: 'text-orange-600 bg-orange-50' } : null,
    stats.openTickets ? { label: 'Open Tickets', value: stats.openTickets, icon: MessageSquare, color: 'text-red-600 bg-red-50' } : null,
    stats.flaggedReviews ? { label: 'Flagged Reviews', value: stats.flaggedReviews, icon: Star, color: 'text-yellow-600 bg-yellow-50' } : null,
    stats.recentSignups ? { label: 'New This Week', value: stats.recentSignups, icon: TrendingUp, color: 'text-indigo-600 bg-indigo-50' } : null,
  ].filter(Boolean) as { label: string; value: number; icon: any; color: string }[];

  const actionLabels: Record<string, string> = {
    'user.created': 'User signed up',
    'user.suspended': 'User suspended',
    'user.deleted': 'User deleted',
    'tutor.verified': 'Tutor verified',
    'tutor.restricted': 'Tutor restricted',
    'payment.refunded': 'Payment refunded',
    'feature_flag.updated': 'Feature flag changed',
    'review.hidden': 'Review hidden',
    'ticket.updated': 'Ticket status changed',
  };

  const actionIcons: Record<string, { icon: any; color: string }> = {
    'user.created': { icon: CheckCircle, color: 'text-green-500' },
    'user.suspended': { icon: AlertTriangle, color: 'text-orange-500' },
    'user.deleted': { icon: AlertTriangle, color: 'text-red-500' },
    'tutor.verified': { icon: CheckCircle, color: 'text-purple-500' },
    'tutor.restricted': { icon: AlertTriangle, color: 'text-orange-500' },
    'payment.refunded': { icon: DollarSign, color: 'text-emerald-500' },
    'feature_flag.updated': { icon: TrendingUp, color: 'text-indigo-500' },
    'review.hidden': { icon: Star, color: 'text-yellow-500' },
    'ticket.updated': { icon: MessageSquare, color: 'text-blue-500' },
  };

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map(card => (
          <div key={card.label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className={`p-3 rounded-xl ${card.color}`}><card.icon className="w-6 h-6" /></div>
            <div>
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-xl font-bold text-gray-900">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {alertCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {alertCards.map(card => (
            <div key={card.label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${card.color}`}><card.icon className="w-5 h-5" /></div>
              <div>
                <p className="text-xs text-gray-500">{card.label}</p>
                <p className="text-lg font-bold text-gray-900">{card.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900">Recent Admin Activity</h2>
        </div>
        {recentAudit.length === 0 ? (
          <p className="text-sm text-gray-400">No recent activity</p>
        ) : (
          <div className="space-y-3">
            {recentAudit.map((entry, i) => {
              const meta = actionIcons[entry.action] ?? { icon: Clock, color: 'text-gray-400' };
              const Icon = meta.icon;
              return (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <Icon className={`w-4 h-4 flex-shrink-0 ${meta.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">{actionLabels[entry.action] ?? entry.action}</span>
                      {entry.target_type && <span className="text-gray-400"> — {entry.target_type}</span>}
                    </p>
                    {(entry.metadata || entry.before_state || entry.after_state) && (
                      <p className="text-xs text-gray-400 truncate">
                        {entry.metadata ? JSON.stringify(entry.metadata) : entry.after_state ? `→ ${JSON.stringify(entry.after_state)}` : ''}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{new Date(entry.created_at).toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
