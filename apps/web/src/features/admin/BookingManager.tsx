import { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, AlertCircle, Filter } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Booking } from '../../shared/types';

const statusVariant = (s: string) => s === 'confirmed' ? 'success' as const : s === 'pending' ? 'warning' as const : s === 'cancelled' ? 'error' as const : 'default' as const;

export default function BookingManager() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  useEffect(() => {
    setLoading(true);
    api.get<{ data: Booking[]; meta: { total: number } }>('/bookings')
      .then(res => {
        let data = res.data;
        if (filterStatus) data = data.filter(b => b.status === filterStatus);
        setBookings(data);
        setTotal(res.meta.total || data.length);
      })
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/bookings/${id}/status`, { status });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: status as any } : b));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  const pageBookings = bookings.slice(offset, offset + limit);

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Bookings</h2>
      <div className="flex gap-3 mb-4">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-left px-4 py-3 font-medium">Time</th>
                <th className="text-left px-4 py-3 font-medium">Duration</th>
                <th className="text-left px-4 py-3 font-medium">Price</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {pageBookings.map(booking => (
                <tr key={booking.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 text-gray-900">{booking.date}</td>
                  <td className="px-4 py-3 text-gray-500">{booking.start_time}</td>
                  <td className="px-4 py-3 text-gray-500">{booking.duration_minutes}min</td>
                  <td className="px-4 py-3 text-gray-500">{booking.total_price} DZD</td>
                  <td className="px-4 py-3"><Badge variant={statusVariant(booking.status)}>{booking.status}</Badge></td>
                  <td className="px-4 py-3">
                    {booking.status === 'pending' && (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => updateStatus(booking.id, 'confirmed')}><span className="text-xs text-green-600">Confirm</span></Button>
                        <Button variant="ghost" size="sm" onClick={() => updateStatus(booking.id, 'cancelled')}><span className="text-xs text-red-500">Cancel</span></Button>
                      </div>
                    )}
                    {booking.status === 'confirmed' && <Button variant="ghost" size="sm" onClick={() => updateStatus(booking.id, 'completed')}><span className="text-xs text-blue-600">Complete</span></Button>}
                  </td>
                </tr>
              ))}
              {pageBookings.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No bookings</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </Card>
    </div>
  );
}
