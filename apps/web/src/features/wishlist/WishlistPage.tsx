import { useState, useEffect } from 'react';
import { Heart, BookOpen, AlertCircle, Trash2, Loader2, User, Clock, Calendar, DollarSign } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card } from '../../shared/components/ui';
import type { Course } from '../../shared/types';

interface WishlistItem {
  id: string;
  course_id: string;
  created_at: string;
  courses: Course;
}

interface Props {
  onNavigate?: (page: string) => void;
}

export default function WishlistPage({ onNavigate }: Props) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchWishlist = () => {
    setLoading(true);
    setError('');
    api.get<{ data: WishlistItem[] }>('/wishlists')
      .then(res => setItems(res.data || []))
      .catch(err => setError(err?.message || 'Failed to load wishlist'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchWishlist(); }, []);

  const removeItem = async (id: string) => {
    try {
      await api.delete(`/wishlists/${id}`);
      setItems(prev => prev.filter(i => i.id !== id));
    } catch {
      setError('Failed to remove item');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Heart className="w-6 h-6 text-red-500" />
        <h2 className="text-xl font-bold text-gray-900">My Favorites</h2>
      </div>

      {loading && <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>}
      {error && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="text-center py-12">
          <Heart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No favorites yet. Browse courses and save the ones you like!</p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(item => (
            <Card key={item.id} className="p-0 overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <span className="text-xs px-2 py-1 bg-primary-50 text-primary-600 rounded-full font-medium">{item.courses.category}</span>
                  <button onClick={() => removeItem(item.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <button onClick={() => onNavigate?.(`course-${item.courses.id}`)} className="text-left w-full mt-3">
                  <h3 className="font-semibold text-gray-900 hover:text-primary-600 transition-colors">{item.courses.title}</h3>
                </button>
                <div className="mt-3 space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2"><User className="w-4 h-4 text-gray-400" />{item.courses.tutor_name || 'Tutor'}</div>
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-gray-400" />{item.courses.date}</div>
                  <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" />{item.courses.time}</div>
                  <div className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400" />{item.courses.price} DZD</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
