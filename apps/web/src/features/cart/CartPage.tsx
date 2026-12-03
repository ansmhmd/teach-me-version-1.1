import { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, Trash2, Plus, Minus, Calendar, Clock, User, AlertCircle, Loader2, CreditCard, Banknote, Smartphone, CheckCircle2 } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Card, Select } from '../../shared/components/ui';
import type { Cart, CartItem } from '../../shared/types';

interface Props {
  onNavigate?: (page: string) => void;
}

const PAYMENT_METHODS = [
  { value: 'ccp', label: 'CCP', icon: CreditCard },
  { value: 'baridimob', label: 'BaridiMob', icon: Smartphone },
  { value: 'chargily', label: 'Chargily', icon: Banknote },
] as const;

const METHOD_LABELS: Record<string, string> = { ccp: 'CCP', baridimob: 'BaridiMob', chargily: 'Chargily' };

export default function CartPage({ onNavigate }: Props) {
  const [cart, setCart] = useState<Cart>({ id: null, items: [], count: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<'ccp' | 'baridimob' | 'chargily'>('ccp');
  const [checkingOut, setCheckingOut] = useState(false);
  const [done, setDone] = useState<{ bookings: string[]; total: number } | null>(null);

  const fetchCart = useCallback(() => {
    setError('');
    api.get<Cart>('/cart')
      .then(setCart)
      .catch(err => setError(err?.message || 'Failed to load cart'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const updateQuantity = async (item: CartItem, quantity: number) => {
    try {
      const res = await api.patch<Cart>(`/cart/items/${item.id}`, { quantity });
      setCart(res);
    } catch {
      setError('Failed to update quantity');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const res = await api.delete<Cart>(`/cart/items/${itemId}`);
      setCart(res);
    } catch {
      setError('Failed to remove item');
    }
  };

  const checkout = async () => {
    setCheckingOut(true);
    setError('');
    try {
      const res = await api.post<{ bookings: string[]; payments: string[]; total: number }>('/cart/checkout', { payment_method: method });
      setDone({ bookings: res.bookings, total: res.total });
    } catch (err: any) {
      setError(err?.message || 'Checkout failed');
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;

  if (done) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center py-14">
          <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900">Order placed!</h2>
          <p className="text-gray-500 mt-2">
            {done.bookings.length} booking(s) created · Total {done.total.toLocaleString()} DZD
          </p>
          <p className="text-sm text-gray-400 mt-1">Your payment is pending admin verification.</p>
          <div className="flex justify-center gap-3 mt-6">
            <Button variant="primary" onClick={() => onNavigate?.('payments')}>View my payments</Button>
            <Button variant="outline" onClick={() => onNavigate?.('courses')}>Browse more courses</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <ShoppingCart className="w-6 h-6 text-primary-600" />
        <h2 className="text-xl font-bold text-gray-900">Shopping Cart</h2>
        {cart.count > 0 && <span className="text-sm text-gray-400">({cart.count} item{cart.count === 1 ? '' : 's'})</span>}
      </div>

      {error && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>}

      {cart.items.length === 0 ? (
        <Card className="text-center py-16 text-gray-400">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium text-gray-600">Your cart is empty</p>
          <p className="text-sm">Add courses to reserve your seat and check out together.</p>
          <div className="mt-6">
            <Button variant="primary" onClick={() => onNavigate?.('courses')}>Browse courses</Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {cart.items.map(item => (
            <Card key={item.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-0">
                  <button onClick={() => onNavigate?.(`course-${item.course_id}`)} className="text-left">
                    <p className="font-semibold text-gray-900 truncate hover:text-primary-600 transition-colors">{item.courses?.title || 'Course'}</p>
                    {item.courses?.title_ar && <p className="text-xs text-gray-400 truncate">{item.courses.title_ar}</p>}
                  </button>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-gray-400" />{item.tutors?.name || item.courses?.tutor_name || 'Tutor'}</span>
                    {item.booking_date && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-gray-400" />{item.booking_date}</span>}
                    {item.start_time && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gray-400" />{item.start_time}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQuantity(item, Math.max(1, item.quantity - 1))} className="p-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-gray-900">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item, item.quantity + 1)} className="p-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-bold text-gray-900 w-28 text-right">{(item.unit_price * item.quantity).toLocaleString()} DZD</p>
                <button onClick={() => removeItem(item.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}

          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div className="w-full sm:w-64">
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment method</label>
                <Select value={method} onChange={e => setMethod(e.target.value as any)}>
                  {PAYMENT_METHODS.map(m => (
                    <option key={m.value} value={m.value}>{METHOD_LABELS[m.value]}</option>
                  ))}
                </Select>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Total ({cart.count} item{cart.count === 1 ? '' : 's'})</p>
                <p className="text-2xl font-bold text-primary-600">{cart.total.toLocaleString()} DZD</p>
              </div>
            </div>
            <Button variant="primary" size="lg" className="w-full" loading={checkingOut} onClick={checkout}>
              Checkout · {cart.total.toLocaleString()} DZD
            </Button>
            <p className="text-xs text-gray-400 text-center">
              Checkout creates pending bookings + payments. An admin will verify your payment before your session is confirmed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}