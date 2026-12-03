import { useState } from 'react';
import { Heart, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { api } from '../../shared/api/client';

interface Props {
  courseId: string;
  initialFavorited?: boolean;
  wishlistItemId?: string;
  size?: 'sm' | 'md';
  onToggle?: (favorited: boolean, itemId?: string) => void;
}

export default function FavoriteButton({ courseId, initialFavorited = false, wishlistItemId: initialItemId, size = 'md', onToggle }: Props) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [itemId, setItemId] = useState(initialItemId);
  const [loading, setLoading] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      if (favorited && itemId) {
        await api.delete(`/wishlists/${itemId}`);
        setFavorited(false);
        setItemId(undefined);
        onToggle?.(false, undefined);
      } else {
        const res = await api.post<{ id: string }>('/wishlists', { course_id: courseId });
        setFavorited(true);
        setItemId(res.id);
        onToggle?.(true, res.id);
      }
    } catch {
      setFavorited(f => !f);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={clsx(
        'flex items-center justify-center rounded-full transition-all duration-200 active:scale-90',
        size === 'sm' ? 'w-7 h-7' : 'w-9 h-9',
        favorited ? 'text-red-500 bg-red-50 hover:bg-red-100' : 'text-gray-400 bg-white/80 hover:bg-red-50 hover:text-red-400'
      )}
      title={favorited ? 'Remove from favorites' : 'Add to favorites'}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heart className={clsx('transition-all', size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5', favorited && 'fill-current')} />}
    </button>
  );
}
