import { useState, useEffect } from 'react';
import { ArrowLeft, BookOpen, Clock, DollarSign, Users, User, Calendar, Star, ChevronDown, ChevronRight, Play, FileText, Monitor, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Badge } from '../../shared/components/ui';
import { ReviewList } from '../reviews/ReviewList';
import FavoriteButton from '../wishlist/FavoriteButton';
import AddToCartButton from '../cart/AddToCartButton';
import type { Course, CourseSection, Tutor } from '../../shared/types';

interface CourseDetailProps {
  courseId: string;
  onBack: () => void;
  onNavigate: (page: string) => void;
}

export default function CourseDetail({ courseId, onBack, onNavigate }: CourseDetailProps) {
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [wishlistItemId, setWishlistItemId] = useState<string | undefined>();

  useEffect(() => {
    api.get<{ data: { id: string; course_id: string }[] }>('/wishlists')
      .then(res => {
        const item = (res.data || []).find(w => w.course_id === courseId);
        if (item) setWishlistItemId(item.id);
      })
      .catch(() => {});
  }, [courseId]);

  useEffect(() => {
    setLoading(true);
    api.get<any>(`/courses/${courseId}`)
      .then(setCourse)
      .catch(err => setError(err?.message || 'Failed to load course'))
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="p-6 text-center text-red-500">{error}</div>;
  if (!course) return <div className="p-6 text-center text-gray-400">Course not found</div>;

  const tutor = course.tutors as Tutor | undefined;
  const sections: CourseSection[] = course.sections || [];

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to courses
      </button>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default">{course.category}</Badge>
              <span className={`text-xs px-2 py-0.5 rounded-full ${course.seats_left > 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                {course.seats_left > 0 ? `${course.seats_left} seats left` : 'Full'}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">{course.title}</h2>
            <p className="text-sm text-gray-500 mt-1">{course.title_ar}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <FavoriteButton courseId={courseId} initialFavorited={!!wishlistItemId} wishlistItemId={wishlistItemId} />
              <span className="text-3xl font-bold text-primary-600">{course.price} DZD</span>
            </div>
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Clock className="w-4 h-4" /> {course.duration}
            </div>
            <AddToCartButton courseId={courseId} onAdded={() => onNavigate('cart')} />
          </div>
        </div>

        <p className="mt-4 text-sm text-gray-600">{course.description}</p>

        <div className="mt-6 flex flex-wrap gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-gray-400" />{course.date}</span>
          {course.time && <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-gray-400" />{course.time}</span>}
          <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-gray-400" />{course.max_students} max</span>
        </div>
      </div>

      {tutor && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Your Instructor</h3>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
              <User className="w-8 h-8 text-primary-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">{tutor.name}</h4>
              <p className="text-sm text-gray-500">{tutor.name_ar}</p>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500 fill-current" />{tutor.rating} ({tutor.review_count})</span>
                <span>{tutor.experience_years} years experience</span>
              </div>
            </div>
            <button onClick={() => onNavigate('tutors')} className="text-sm text-primary-600 hover:underline">View Profile</button>
          </div>
          {tutor.bio && <p className="mt-3 text-sm text-gray-600">{tutor.bio}</p>}
        </div>
      )}

      {sections.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="p-6 pb-3">
            <h3 className="font-semibold text-gray-900">Course Syllabus ({sections.length} sections)</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {sections.map(section => {
              const isOpen = expandedSection === section.id;
              const materials = (section as any).course_materials || [];
              return (
                <div key={section.id}>
                  <button onClick={() => setExpandedSection(isOpen ? null : section.id)}
                    className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors text-left">
                    <div>
                      <span className="text-sm font-medium text-gray-900">{section.title}</span>
                      {section.title_ar && <p className="text-xs text-gray-400">{section.title_ar}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{materials.length} items</span>
                      {isOpen ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                    </div>
                  </button>
                  {isOpen && materials.length > 0 && (
                    <div className="px-6 pb-4 space-y-1">
                      {materials.map((m: any, i: number) => (
                        <div key={i} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-600">
                          {m.type === 'video' ? <Play className="w-4 h-4 text-primary-500" /> :
                           m.type === 'pdf' ? <FileText className="w-4 h-4 text-red-500" /> :
                           <Monitor className="w-4 h-4 text-gray-400" />}
                          <span className="flex-1">{m.title}</span>
                          {m.is_free_preview && <Badge variant="warning">Preview</Badge>}
                        </div>
                      ))}
                    </div>
                  )}
                  {isOpen && materials.length === 0 && (
                    <div className="px-6 pb-4 text-sm text-gray-400">No materials in this section</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Reviews</h3>
        <ReviewList tutorId={course.tutor_id} />
      </div>

      {course.related_courses?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Related Courses</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {course.related_courses.map((rc: any) => (
              <button key={rc.id} onClick={() => onNavigate(`course-${rc.id}`)}
                className="text-left bg-gray-50 rounded-xl p-4 hover:bg-primary-50 transition-colors">
                <p className="text-sm font-medium text-gray-900 truncate">{rc.title}</p>
                <p className="text-xs text-gray-400 mt-1">{rc.category}</p>
                <p className="text-sm font-semibold text-primary-600 mt-2">{rc.price} DZD</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
