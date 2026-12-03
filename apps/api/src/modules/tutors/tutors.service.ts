import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { logger } from '../../common/logger';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { sanitizeText } from '../../common/sanitizer';

@Injectable()
export class TutorsService {
  async list(dto: OffsetPaginationDto, filters?: Record<string, any>) {
    return paginateOffset<any>(supabase, 'tutors', dto, { ...filters, is_verified: true });
  }

  async getById(id: string) {
    const { data, error } = await supabase.from('tutors').select('*, schedules(*)').eq('id', id).single();
    if (error || !data) throw new NotFoundException('Tutor not found');
    return data;
  }

  async getMyStats(userId: string) {
    const { data: tutorProfile } = await supabase
      .from('tutors')
      .select('id, name, rating, review_count, hourly_rate, is_verified')
      .eq('user_id', userId)
      .single();

    if (!tutorProfile) throw new NotFoundException('Tutor profile not found');

    const tutorId = tutorProfile.id;

    const { data: bookings } = await supabase
      .from('bookings')
      .select('id, status, total_price, duration_minutes, date')
      .eq('tutor_id', tutorId);

    const all = bookings || [];
    const completed = all.filter(b => b.status === 'completed');
    const confirmed = all.filter(b => b.status === 'confirmed');
    const upcoming = confirmed.filter(b => new Date(b.date || '') >= new Date());
    const earnings = completed.reduce((sum, b) => sum + (b.total_price || 0), 0);
    const hoursTaught = completed.reduce((sum, b) => sum + (b.duration_minutes || 0), 0) / 60;

    const { data: reviews } = await supabase
      .from('reviews')
      .select('id, rating, comment, created_at, profiles(full_name)')
      .eq('tutor_id', tutorId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .limit(10);

    const { data: studentBookings } = await supabase
      .from('bookings')
      .select('student_id, profiles!inner(user_id, full_name, avatar_url)')
      .eq('tutor_id', tutorId)
      .order('date', { ascending: false })
      .limit(100);

    const studentMap = new Map<string, any>();
    (studentBookings || []).forEach(sb => {
      const profile = (sb as any).profiles;
      if (profile && !studentMap.has(sb.student_id)) {
        studentMap.set(sb.student_id, { user_id: sb.student_id, full_name: profile.full_name, avatar_url: profile.avatar_url });
      }
    });

    return {
      profile: tutorProfile,
      earnings,
      hoursTaught: Math.round(hoursTaught * 10) / 10,
      totalBookings: all.length,
      completedBookings: completed.length,
      upcomingSessions: upcoming.length,
      avgRating: tutorProfile.rating,
      reviewCount: tutorProfile.review_count,
      recentReviews: reviews || [],
      students: Array.from(studentMap.values()).slice(0, 50),
    };
  }

  async getReviews(tutorId: string, dto: OffsetPaginationDto) {
    const { data: tutor } = await supabase.from('tutors').select('id').eq('id', tutorId).single();
    if (!tutor) throw new NotFoundException('Tutor not found');

    const { data, count, error } = await supabase
      .from('reviews')
      .select('*, profiles!inner(full_name, avatar_url)', { count: 'exact' })
      .eq('tutor_id', tutorId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .range((dto.page - 1) * dto.limit, dto.page * dto.limit - 1);

    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page: dto.page, limit: dto.limit, totalPages: Math.ceil((count || 0) / dto.limit) } };
  }

  async create(userId: string, profile: Record<string, any>) {
    const sanitized: Record<string, any> = {
      user_id: userId,
      name: sanitizeText(profile.name || ''),
      name_ar: sanitizeText(profile.name_ar || ''),
      bio: sanitizeText(profile.bio || ''),
      bio_ar: sanitizeText(profile.bio_ar || ''),
      subjects: Array.isArray(profile.subjects) ? profile.subjects.map(sanitizeText) : [],
      hourly_rate: typeof profile.hourly_rate === 'number' ? Math.max(0, profile.hourly_rate) : 0,
      languages: Array.isArray(profile.languages) ? profile.languages.map(sanitizeText) : [],
      category: sanitizeText(profile.category || ''),
    };

    const { data, error } = await supabase.from('tutors').insert(sanitized).select().single();
    if (error) throw error;
    logger.info('Tutor profile created', { userId });
    return data;
  }

  async update(tutorId: string, userId: string, role: string, profile: Record<string, any>) {
    const { data: existing } = await supabase.from('tutors').select('user_id').eq('id', tutorId).single();
    if (!existing || (existing.user_id !== userId && role !== 'admin')) throw new ForbiddenException();

    const allowedFields = ['name', 'name_ar', 'bio', 'bio_ar', 'subjects', 'hourly_rate', 'languages', 'category', 'video_url', 'is_online'];
    const sanitized: Record<string, any> = {};
    for (const key of Object.keys(profile)) {
      if (allowedFields.includes(key)) {
        const value = profile[key];
        if (typeof value === 'string') {
          sanitized[key] = sanitizeText(value);
        } else if (key === 'hourly_rate' && typeof value === 'number') {
          sanitized[key] = Math.max(0, value);
        } else if (Array.isArray(value)) {
          sanitized[key] = value.map(sanitizeText);
        } else {
          sanitized[key] = value;
        }
      }
    }

    if (Object.keys(sanitized).length === 0) throw new ForbiddenException('No valid fields to update');

    const { data, error } = await supabase.from('tutors').update(sanitized).eq('id', tutorId).select().single();
    if (error) throw error;
    return data;
  }
}
