import { useState, useEffect } from 'react';
import { Loader2, AlertCircle, Receipt, Printer, Wallet, Download } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card } from '../../shared/components/ui';

interface PaymentRecord {
  id: string;
  amount: number;
  method: string;
  transaction_id?: string;
  status: string;
  created_at: string;
  bookings: {
    date: string;
    start_time: string;
    duration_minutes: number;
    status: string;
    courses?: { title: string } | null;
    tutors: { name: string; subjects: string[]; hourly_rate: number };
  };
}

const METHOD_LABELS: Record<string, string> = { ccp: 'CCP', baridimob: 'BaridiMob', chargily: 'Chargily' };
const STATUS_STYLES: Record<string, string> = {
  approved: 'bg-green-50 text-green-600',
  pending: 'bg-amber-50 text-amber-600',
  rejected: 'bg-red-50 text-red-600',
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<{ data: PaymentRecord[]; meta: { total: number } }>('/payments/mine?limit=50')
      .then(res => { setPayments(res.data || []); setTotal(res.meta?.total ?? 0); })
      .catch(err => setError(err?.message || 'Failed to load payments'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>;

  const openReceipt = async (id: string) => {
    try {
      const html = await api.getHtml(`/payments/${id}/receipt`);
      const blob = new Blob([html], { type: 'text/html' });
      window.open(URL.createObjectURL(blob), '_blank');
    } catch {
      // fall back to authenticated-less URL as last resort
      window.open(`/api/v1/payments/${id}/receipt`, '_blank');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Payments</h2>
          <p className="text-sm text-gray-500 mt-1">{total} payment(s)</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500 bg-white dark:bg-gray-800 rounded-xl px-4 py-2 border border-gray-100 dark:border-gray-700">
          <Wallet className="w-4 h-4 text-primary-600" />
          Total recorded: {payments.reduce((s, p) => s + (p.amount || 0), 0).toLocaleString()} DZD
        </div>
      </div>

      {payments.length === 0 ? (
        <Card className="text-center py-16 text-gray-400">
          <Receipt className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No payments yet</p>
          <p className="text-sm">Your payment receipts will appear here once you book a session.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {payments.map(p => (
            <Card key={p.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900">{p.bookings?.tutors?.name || 'Tutor'}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLES[p.status] || 'bg-gray-50 text-gray-600'}`}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {p.bookings?.courses?.title || (p.bookings?.tutors?.subjects || []).slice(0, 2).join(', ') || 'Private session'}
                    {' · '}{p.bookings?.date} at {p.bookings?.start_time} · {p.bookings?.duration_minutes}min
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {METHOD_LABELS[p.method] || p.method} · Ref #{p.id.slice(0, 8).toUpperCase()} · {new Date(p.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{p.amount.toLocaleString()} DZD</p>
                  </div>
                  <button onClick={() => openReceipt(p.id)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-xl px-3 py-2 transition-all duration-200 hover:-translate-y-0.5">
                    <Download className="w-3.5 h-3.5" /> Receipt
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Printer className="w-3.5 h-3.5" />
        Receipts open as a printable page — use the browser's "Print / Save as PDF" to download.
      </div>
    </div>
  );
}