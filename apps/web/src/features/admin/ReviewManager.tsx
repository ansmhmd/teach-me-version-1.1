import { useState, useEffect, useMemo } from 'react';
import { Star, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Review } from '../../shared/types';

export default function ReviewManager() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  useEffect(() => {
    setLoading(true);
    api.get<{ data: Review[]; meta: { total: number } }>(`/admin/reviews?page=${page}&limit=${limit}`)
      .then(res => { setReviews(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [page]);

  const toggleHide = async (review: Review) => {
    const hidden = !review.is_hidden;
    const reason = hidden ? prompt('Reason for hiding this review:') : undefined;
    if (hidden && !reason) return;
    try {
      await api.put(`/admin/reviews/${review.id}/hide`, { hidden, reason });
      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, is_hidden: hidden } : r));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Reviews</h2>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Rating</th>
                <th className="text-left px-4 py-3 font-medium">Comment</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {reviews.map(review => (
                <tr key={review.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs max-w-xs truncate">{review.comment || '—'}</td>
                  <td className="px-4 py-3">{review.is_hidden ? <Badge variant="error">Hidden</Badge> : <Badge variant="success">Visible</Badge>}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{new Date(review.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" onClick={() => toggleHide(review)}>
                      {review.is_hidden ? <Eye className="w-4 h-4 text-green-600" /> : <EyeOff className="w-4 h-4 text-amber-600" />}
                    </Button>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No reviews yet</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </Card>
    </div>
  );
}
