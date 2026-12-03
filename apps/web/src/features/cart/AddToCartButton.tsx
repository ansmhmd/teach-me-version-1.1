import { useState } from 'react';
import { ShoppingCart, Check } from 'lucide-react';
import { api } from '../../shared/api/client';

interface Props {
  courseId: string;
  variant?: 'solid' | 'outline' | 'ghost';
  size?: 'sm' | 'md';
  onAdded?: () => void;
}

export default function AddToCartButton({ courseId, variant = 'solid', size = 'md', onAdded }: Props) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const base = 'flex items-center justify-center gap-1.5 rounded-xl font-medium transition-all duration-300 active:scale-[0.96]';
  const sizeCls = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const variantCls = {
    solid: 'bg-primary-600 text-white hover:bg-primary-700 shadow-md shadow-primary-500/25 hover:shadow-primary-600/30',
    outline: 'bg-white border border-gray-200 text-gray-700 hover:border-primary-400 hover:text-primary-600',
    ghost: 'text-gray-500 hover:text-primary-600 hover:bg-primary-50',
  }[variant];

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (added) return;
    setAdding(true);
    try {
      await api.post('/cart/items', { course_id: courseId, quantity: 1 });
      setAdded(true);
      onAdded?.();
    } catch {
      setAdded(false);
    } finally {
      setAdding(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={adding}
      className={`${base} ${sizeCls} ${variant === 'solid' && added ? 'bg-green-500 hover:bg-green-600 shadow-green-500/25' : variantCls} ${added ? 'dark:text-white' : ''}`}
    >
      {added ? <><Check className="w-4 h-4" /> Added</> : <><ShoppingCart className="w-4 h-4" /> Add to Cart</>}
    </button>
  );
}