import { useState, useEffect, useMemo } from 'react';
import { Plus, Edit, Trash2, AlertCircle, BookOpen } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Card, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Course } from '../../shared/types';

export default function CourseManager() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  useEffect(() => {
    api.get<{ data: Course[] }>('/courses')
      .then(res => { setCourses(res.data); setTotal(res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load courses'))
      .finally(() => setLoading(false));
  }, []);

  const pageCourses = useMemo(() => courses.slice(offset, offset + limit), [courses, offset, limit]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      setCourses(prev => { const n = prev.filter(c => c.id !== id); setTotal(n.length); return n; });
    } catch (err: any) { setError(err?.message || 'Delete failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Courses</h2>
        <Button size="sm"><Plus className="w-4 h-4" /> Add Course</Button>
      </div>

      {courses.length === 0 ? (
        <div className="text-center text-gray-400 py-20">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No courses yet</p>
          <p className="text-sm">Click "Add Course" to create one.</p>
        </div>
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Title</th>
                  <th className="text-left px-4 py-3 font-medium">Tutor</th>
                  <th className="text-left px-4 py-3 font-medium">Category</th>
                  <th className="text-left px-4 py-3 font-medium">Price</th>
                  <th className="text-left px-4 py-3 font-medium">Seats</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100/50">
                {pageCourses.map(course => (
                  <tr key={course.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{course.title}</td>
                    <td className="px-4 py-3 text-gray-500">{course.tutor_name || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{course.category || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{course.price} DZD</td>
                    <td className="px-4 py-3 text-gray-500">{course.seats_left}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" title="Edit"><Edit className="w-4 h-4 text-blue-600" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(course.id)} title="Delete"><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-gray-100/50">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </Card>
      )}
    </div>
  );
}
