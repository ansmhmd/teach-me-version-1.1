import { useState, useEffect } from 'react';
import { Star, AlertCircle, User, Loader2 } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card, Pagination, Badge } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Review } from '../../shared/types';

interface ReviewListProps {
  tutorId: string;
}

export function ReviewList({ tutorId }: ReviewListProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, total, setTotal, totalPages } = usePagination(1, 10);

  useEffect(() => {
    setLoading(true);
    api.get<{ data: Review[]; meta: { total: number } }>(`/tutors/${tutorId}/reviews?page=${page}&limit=10`)
      .then(res => { setReviews(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load reviews'))
      .finally(() => setLoading(false));
  }, [tutorId, page]);

  if (loading) return <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary-600" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-500 text-sm"><AlertCircle className="w-4 h-4" />{error}</div>;
  if (reviews.length === 0) return <p className="text-gray-400 text-sm text-center py-6">No reviews yet</p>;

  return (
    <div className="space-y-4">
      {reviews.map(review => (
        <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center"><User className="w-3.5 h-3.5 text-gray-500" /></div>
            <span className="text-sm font-medium text-gray-700">{review.profiles?.full_name || 'Student'}</span>
          </div>
          <div className="flex items-center gap-2 mb-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={`w-3.5 h-3.5 ${i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'}`} />
            ))}
            <span className="text-xs text-gray-400 ml-1">{new Date(review.created_at).toLocaleDateString()}</span>
          </div>
          {review.comment && <p className="text-sm text-gray-600">{review.comment}</p>}
        </div>
      ))}
      {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  );
}
