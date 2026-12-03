import { useState, useEffect } from 'react';
import { Upload, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Input, Select } from '../../shared/components/ui';
import type { Booking } from '../../shared/types';

const methods = ['ccp', 'baridimob', 'chargily'] as const;

export default function ReceiptUpload() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingId, setBookingId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'ccp' | 'baridimob' | 'chargily'>('ccp');
  const [transactionId, setTransactionId] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api.get<{ data: Booking[] }>('/bookings')
      .then(res => setBookings(res.data))
      .catch(err => setError(err?.message || 'Failed to load bookings'))
      .finally(() => setFetching(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    if (!bookingId || !amount) { setError('Booking and amount are required.'); return; }
    setLoading(true);
    try {
      await api.post('/payments', {
        booking_id: bookingId,
        amount: parseFloat(amount),
        method,
        transaction_id: transactionId || undefined,
        receipt_url: receiptUrl || undefined,
      });
      setSuccess(true);
      setAmount('');
      setTransactionId('');
      setReceiptUrl('');
      setBookingId('');
    } catch (err: any) { setError(err?.message || 'Upload failed'); }
    finally { setLoading(false); }
  };

  if (fetching) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;

  return (
    <div className="max-w-lg mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600"><Upload className="w-5 h-5" /></div>
          <h2 className="text-xl font-bold text-gray-900">Upload Receipt</h2>
        </div>

        {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl mb-4 flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}
        {success && <div className="bg-green-50 text-green-600 text-sm p-3 rounded-xl mb-4 flex items-center gap-2"><CheckCircle className="w-4 h-4" />Payment submitted successfully!</div>}

        {bookings.length === 0 && !fetching ? (
          <div className="text-center text-gray-400 py-10">
            <p className="text-sm">No bookings available.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select label="Booking" value={bookingId} onChange={e => setBookingId(e.target.value)} required>
              <option value="">Select a booking</option>
              {bookings.map(b => (
                <option key={b.id} value={b.id}>{b.id.slice(0, 8)}... — {b.total_price} DZD ({b.status})</option>
              ))}
            </Select>
            <Input type="number" label="Amount (DZD)" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} required placeholder="e.g. 2000" />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
              <div className="flex gap-2">
                {methods.map(m => (
                  <button key={m} type="button" onClick={() => setMethod(m)} className={`flex-1 py-2.5 text-sm font-medium rounded-xl border transition-all capitalize ${method === m ? 'bg-primary-50 border-primary-500 text-primary-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'}`}>{m}</button>
                ))}
              </div>
            </div>
            <Input type="text" label="Transaction ID" value={transactionId} onChange={e => setTransactionId(e.target.value)} placeholder="e.g. TXN-12345" />
            <Input type="url" label="Receipt URL" value={receiptUrl} onChange={e => setReceiptUrl(e.target.value)} placeholder="https://example.com/receipt.pdf" />
            <button type="submit" disabled={loading} className="w-full py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 disabled:opacity-50 transition-all text-sm flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {loading ? 'Submitting...' : 'Submit Payment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
