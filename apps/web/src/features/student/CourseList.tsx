import { useState, useEffect } from 'react';
import { BookOpen, User, Calendar, Clock, DollarSign, Users, AlertCircle, Search } from 'lucide-react';
import { api } from '../../shared/api/client';
import { usePagination } from '../../shared/hooks/usePagination';
import FavoriteButton from '../wishlist/FavoriteButton';
import AddToCartButton from '../cart/AddToCartButton';
import type { Course } from '../../shared/types';

interface CourseListProps {
  onNavigate?: (page: string) => void;
}

export default function CourseList({ onNavigate }: CourseListProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wishlistMap, setWishlistMap] = useState<Record<string, string>>({});
  const { page, setPage, hasNext, hasPrev } = usePagination();

  useEffect(() => {
    api.get<{ data: { id: string; course_id: string }[] }>('/wishlists')
      .then(res => {
        const map: Record<string, string> = {};
        (res.data || []).forEach(item => { map[item.course_id] = item.id; });
        setWishlistMap(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (category) params.set('category', category);
    if (debouncedSearch) params.set('search', debouncedSearch);
    api.get<{ data: Course[]; meta: { hasNextPage: boolean } }>(`/courses?${params}`)
      .then(res => { setCourses(res.data || []); })
      .catch(err => setError(err?.message || 'Failed to load courses'))
      .finally(() => setLoading(false));
  }, [page, category, debouncedSearch]);

  const categories = [...new Set(courses.map(c => c.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-gray-900">Available Courses</h2>
        <div className="flex items-center gap-3">
          <div className="relative max-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setCategory('')} className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all ${!category ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>All</button>
            {categories.map(c => (
              <button key={c} onClick={() => setCategory(c)} className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all ${category === c ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{c}</button>
            ))}
          </div>
        </div>
      </div>

      {loading && <div className="text-center py-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /><p className="text-gray-400 text-sm mt-3">Loading courses...</p></div>}
      {error && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>}
      {!loading && !error && courses.length === 0 && (
        <div className="text-center py-12"><BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500 text-sm">No courses found. Try a different category.</p></div>
      )}
      {!loading && !error && courses.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(course => (
            <div key={course.id} onClick={() => onNavigate?.(`course-${course.id}`)} className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-all cursor-pointer">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <span className="text-xs px-2 py-1 bg-primary-50 text-primary-600 rounded-full font-medium">{course.category}</span>
                  <FavoriteButton courseId={course.id} initialFavorited={!!wishlistMap[course.id]} wishlistItemId={wishlistMap[course.id]} size="sm" />
                </div>
                <h3 className="mt-2 font-semibold text-gray-900">{course.title}</h3>
                <div className="mt-3 space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2"><User className="w-4 h-4 text-gray-400" />{course.tutor_name || 'Tutor'}</div>
                  <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-gray-400" />{course.date}</div>
                  <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" />{course.time}</div>
                  <div className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400" />{course.price} DZD</div>
                  <div className="flex items-center gap-2"><Users className="w-4 h-4 text-gray-400" />{course.seats_left} seats left</div>
                </div>
                <div className="mt-4 flex justify-end">
                  <AddToCartButton courseId={course.id} variant="outline" size="sm" onAdded={() => onNavigate?.('cart')} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-center gap-3">
        <button disabled={!hasPrev} onClick={() => setPage(p => p - 1)} className="px-4 py-2 text-sm font-medium rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
        <span className="text-sm text-gray-500">Page {page}</span>
        <button disabled={!hasNext} onClick={() => setPage(p => p + 1)} className="px-4 py-2 text-sm font-medium rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
      </div>
    </div>
  );
}
