import { useState, useEffect } from 'react';
import { Search, Star, BookOpen, Globe, Clock, DollarSign, ChevronRight, X, User, Award, Languages, Video, MessageSquare } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge } from '../../shared/components/ui';
import { ReviewList } from '../reviews/ReviewList';
import type { Tutor } from '../../shared/types';

export default function TutorList() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Tutor | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    api.get<{ data: Tutor[] }>(`/tutors${params}`)
      .then(res => setTutors(res.data))
      .catch(err => setError(err?.message || 'Failed to load tutors'))
      .finally(() => setLoading(false));
  }, [search]);

  const categories = [...new Set(tutors.map(t => t.category).filter(Boolean))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-gray-900">Find a Tutor</h2>
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tutors, subjects..." className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
        </div>
      </div>

      {loading && <div className="text-center py-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /><p className="text-gray-400 text-sm mt-3">Loading tutors...</p></div>}
      {error && <div className="text-red-500 text-sm bg-red-50 p-4 rounded-xl">{error}</div>}
      {!loading && !error && tutors.length === 0 && (
        <div className="text-center py-12"><User className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500 text-sm">{search ? 'No tutors match your search.' : 'No tutors available yet.'}</p></div>
      )}
      {!loading && !error && tutors.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tutors.map(tutor => (
            <div key={tutor.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-all cursor-pointer" onClick={() => setSelected(tutor)}>
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0"><User className="w-6 h-6 text-primary-600" /></div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900 truncate">{tutor.name}</h3>
                  <p className="text-xs text-gray-500 truncate">{tutor.name_ar}</p>
                </div>
                <div className="flex items-center gap-1 text-amber-500 flex-shrink-0"><Star className="w-3.5 h-3.5 fill-current" /><span className="text-sm font-medium text-gray-700">{tutor.rating}</span></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tutor.subjects.slice(0, 3).map(s => <span key={s} className="text-xs px-2 py-0.5 bg-primary-50 text-primary-600 rounded-full">{s}</span>)}
                {tutor.subjects.length > 3 && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">+{tutor.subjects.length - 3}</span>}
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />{tutor.hourly_rate}/h</span>
                <span className="flex items-center gap-1"><Award className="w-3.5 h-3.5" />{tutor.experience_years}yr</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${tutor.is_online ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}'}`}>{tutor.is_online ? 'Online' : 'Offline'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center"><User className="w-7 h-7 text-primary-600" /></div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selected.name}</h3>
                  <p className="text-sm text-gray-500">{selected.name_ar}</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
              <span className="flex items-center gap-1"><Star className="w-4 h-4 text-amber-500 fill-current" />{selected.rating} ({selected.review_count})</span>
              <span className="flex items-center gap-1"><Award className="w-4 h-4" />{selected.experience_years}yr exp</span>
              <span className={`px-2 py-0.5 text-xs rounded-full ${selected.is_online ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>{selected.is_online ? 'Online' : 'Offline'}</span>
            </div>

            <p className="text-sm text-gray-600 mb-4">{selected.bio}</p>

            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-gray-400" /><span className="text-gray-700"><strong>Subjects:</strong> {selected.subjects.join(', ')}</span></div>
              <div className="flex items-center gap-2"><Languages className="w-4 h-4 text-gray-400" /><span className="text-gray-700"><strong>Languages:</strong> {selected.languages.join(', ')}</span></div>
              <div className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400" /><span className="text-gray-700"><strong>Rate:</strong> {selected.hourly_rate} DZD/hour</span></div>
              {selected.video_url && <div className="flex items-center gap-2"><Video className="w-4 h-4 text-gray-400" /><a href={selected.video_url} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">Intro Video</a></div>}
              {selected.schedules && selected.schedules.length > 0 && (
                <div>
                  <strong className="text-gray-700">Availability:</strong>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    {selected.schedules.filter(s => s.is_available).map(s => (
                      <span key={s.id} className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-lg">
                        Day {s.day_of_week}: {s.start_time}-{s.end_time}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4 text-gray-400" />
                <h4 className="text-sm font-semibold text-gray-900">Reviews ({selected.review_count})</h4>
              </div>
              <ReviewList tutorId={selected.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
