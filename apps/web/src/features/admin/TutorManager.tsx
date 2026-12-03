import { useState, useEffect, useMemo } from 'react';
import { Shield, ShieldOff, Ban, AlertCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Tutor } from '../../shared/types';

export default function TutorManager() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, total, setTotal, totalPages, offset } = usePagination(1, 10);

  const PAGE_SIZE = 10;

  useEffect(() => {
    setLoading(true);
    api.get<{ data: Tutor[] }>('/tutors')
      .then(res => { setTutors(res.data); setTotal(res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load tutors'))
      .finally(() => setLoading(false));
  }, []);

  const pageTutors = useMemo(() => tutors.slice(offset, offset + PAGE_SIZE), [tutors, offset]);

  const toggleVerify = async (tutor: Tutor) => {
    try {
      await api.put(`/admin/tutors/${tutor.id}/verify`, { is_verified: !tutor.is_verified });
      setTutors(prev => prev.map(t => t.id === tutor.id ? { ...t, is_verified: !t.is_verified } : t));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const restrictTutor = async (tutor: Tutor) => {
    try {
      await api.put(`/admin/tutors/${tutor.id}/restrict`, {});
      setTutors(prev => { const n = prev.filter(t => t.id !== tutor.id); setTotal(n.length); return n; });
    } catch (err: any) { setError(err?.message || 'Restrict failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  if (tutors.length === 0) {
    return (
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Tutors</h2>
        <div className="text-center text-gray-400 py-20">
          <Shield className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No tutors yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Tutors</h2>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Name</th>
                <th className="text-left px-4 py-3 font-medium">Subjects</th>
                <th className="text-left px-4 py-3 font-medium">Rate</th>
                <th className="text-left px-4 py-3 font-medium">Verified</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {pageTutors.map(tutor => (
                <tr key={tutor.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{tutor.name}</td>
                  <td className="px-4 py-3 text-gray-500">{tutor.subjects?.join(', ') || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{tutor.hourly_rate} DZD/h</td>
                  <td className="px-4 py-3">
                    <Badge variant={tutor.is_verified ? 'success' : 'default'}>
                      {tutor.is_verified ? 'Verified' : 'Unverified'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleVerify(tutor)}
                        title={tutor.is_verified ? 'Unverify' : 'Verify'}
                      >
                        {tutor.is_verified ? <ShieldOff className="w-4 h-4 text-amber-600" /> : <Shield className="w-4 h-4 text-green-600" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => restrictTutor(tutor)} title="Restrict">
                        <Ban className="w-4 h-4 text-red-500" />
                      </Button>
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
    </div>
  );
}
