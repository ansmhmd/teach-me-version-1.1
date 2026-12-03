import { useState, useEffect, useMemo } from 'react';
import { Check, X, AlertCircle, ExternalLink } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Payment } from '../../shared/types';

export default function PaymentVerification() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  useEffect(() => {
    api.get<{ data: Payment[] }>('/payments')
      .then(res => { setPayments(res.data); setTotal(res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load payments'))
      .finally(() => setLoading(false));
  }, []);

  const pagePayments = useMemo(() => payments.slice(offset, offset + limit), [payments, offset, limit]);
  const hasPending = payments.some(p => p.status === 'pending');

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.put(`/payments/${id}/verify`, { status });
      setPayments(prev => prev.map(p => p.id === id ? { ...p, status } : p));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  if (payments.length === 0) {
    return (
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Verification</h2>
        <div className="text-center text-gray-400 py-20">
          <Check className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No payments yet</p>
        </div>
      </div>
    );
  }

  const statusVariant = (s: string) => s === 'approved' ? 'success' as const : s === 'rejected' ? 'error' as const : 'warning' as const;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Verification</h2>
      {hasPending && (
        <div className="bg-amber-50 text-amber-700 text-sm p-3 rounded-xl mb-4 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> Some payments are pending review.
        </div>
      )}
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Booking</th>
                <th className="text-left px-4 py-3 font-medium">Amount</th>
                <th className="text-left px-4 py-3 font-medium">Method</th>
                <th className="text-left px-4 py-3 font-medium">Transaction ID</th>
                <th className="text-left px-4 py-3 font-medium">Receipt</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {pagePayments.map(payment => (
                <tr key={payment.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 text-gray-500">{payment.booking_id.slice(0, 8)}...</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{payment.amount} DZD</td>
                  <td className="px-4 py-3 capitalize text-gray-500">{payment.method}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{payment.transaction_id || '—'}</td>
                  <td className="px-4 py-3">
                    {payment.receipt_url ? (
                      <a href={payment.receipt_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1 text-xs"><ExternalLink className="w-3 h-3" /> View</a>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(payment.status)}>{payment.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {payment.status === 'pending' ? (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => updateStatus(payment.id, 'approved')} title="Approve"><Check className="w-4 h-4 text-green-600" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => updateStatus(payment.id, 'rejected')} title="Reject"><X className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    ) : <span className="text-gray-400 text-xs">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50">
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </Card>
    </div>
  );
}
