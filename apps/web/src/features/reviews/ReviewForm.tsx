import { useState } from 'react';
import { Star, Loader2, CheckCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button } from '../../shared/components/ui';
import type { Review } from '../../shared/types';

interface ReviewFormProps {
  bookingId: string;
  tutorName?: string;
  onSuccess?: (review: Review) => void;
}

export function ReviewForm({ bookingId, tutorName, onSuccess }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (rating < 1) return;
    setSubmitting(true);
    setError('');
    try {
      const review = await api.post<Review>(`/bookings/${bookingId}/review`, { rating, comment: comment.trim() || undefined });
      setSubmitted(true);
      onSuccess?.(review);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-xl">
        <CheckCircle className="w-4 h-4" /> Merci ! Your review has been submitted.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h4 className="text-sm font-semibold text-gray-900 mb-2">{tutorName ? `Rate your session with ${tutorName}` : 'Rate your session'}</h4>

      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: 5 }, (_, i) => {
          const filled = i < (hover || rating);
          return (
            <button key={i} type="button" onClick={() => setRating(i + 1)} onMouseEnter={() => setHover(i + 1)} onMouseLeave={() => setHover(0)}
              className={`cursor-pointer transition-transform hover:scale-110 ${filled ? 'text-amber-400' : 'text-gray-200'}`}>
              <Star className={`w-6 h-6 ${filled ? 'fill-amber-400' : ''}`} />
            </button>
          );
        })}
        {rating > 0 && <span className="text-xs text-gray-400 ml-2">{rating}/5</span>}
      </div>

      <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Share your experience (optional)..."
        rows={2} className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 mb-3" />

      {error && <p className="text-red-500 text-xs mb-2">{error}</p>}

      <Button size="sm" onClick={handleSubmit} disabled={rating < 1 || submitting}>
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit Review'}
      </Button>
    </div>
  );
}
