import { Injectable, ForbiddenException, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { logger } from '../../common/logger';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { CertificatesService } from '../certificates/certificates.service';

@Injectable()
export class BookingsService {
  constructor(@Inject(CertificatesService) private readonly certificatesService: CertificatesService) {}

  async list(dto: OffsetPaginationDto, userId: string, role: string) {
    if (role === 'admin') {
      return paginateOffset<any>(supabase, 'bookings', dto);
    }

    if (role === 'teacher') {
      const { data: tutorProfile } = await supabase
        .from('tutors')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!tutorProfile) {
        return { data: [], meta: { total: 0, page: 1, limit: dto.limit, totalPages: 0, hasNextPage: false, hasPreviousPage: false } };
      }

      return paginateOffset<any>(supabase, 'bookings', dto, { tutor_id: tutorProfile.id });
    }

    return paginateOffset<any>(supabase, 'bookings', dto, { student_id: userId });
  }

  async getStats(userId: string, role: string) {
    if (role !== 'student') return {};

    const { data: all } = await supabase
      .from('bookings')
      .select('status, duration_minutes, date, total_price, tutor_id')
      .eq('student_id', userId);

    const mine = all || [];
    const completed = mine.filter(b => b.status === 'completed');
    const totalHours = completed.reduce((sum, b) => sum + (b.duration_minutes || 0), 0) / 60;
    const confirmed = mine.filter(b => b.status === 'confirmed');
    const upcoming = confirmed.filter(b => new Date(b.date || '') >= new Date());

    return {
      total: mine.length,
      completed: completed.length,
      totalHours: Math.round(totalHours * 10) / 10,
      upcoming: upcoming.length,
      confirmed: confirmed.length,
      pending: mine.filter(b => b.status === 'pending').length,
      cancelled: mine.filter(b => b.status === 'cancelled').length,
      totalSpent: completed.reduce((sum, b) => sum + (b.total_price || 0), 0),
      completedDates: completed.map(b => b.date).sort(),
    };
  }

  async create(studentId: string, booking: { tutor_id: string; course_id?: string; date: string; start_time: string; duration_minutes: number; total_price: number; notes?: string }) {
    const { data: tutor } = await supabase
      .from('tutors')
      .select('id')
      .eq('id', booking.tutor_id)
      .single();

    if (!tutor) {
      throw new NotFoundException('Tutor not found');
    }

    if (booking.course_id) {
      const { data: course } = await supabase
        .from('courses')
        .select('id, tutor_id')
        .eq('id', booking.course_id)
        .single();

      if (!course) {
        throw new NotFoundException('Course not found');
      }

      if (course.tutor_id !== booking.tutor_id) {
        throw new ForbiddenException('Course does not belong to this tutor');
      }
    }

    const { data, error } = await supabase.from('bookings').insert({
      ...booking,
      student_id: studentId,
      status: 'pending',
    }).select().single();
    if (error) throw error;
    logger.audit('booking.created', studentId, { bookingId: data.id, tutorId: booking.tutor_id });
    return data;
  }

  async updateStatus(id: string, status: string, role: string) {
    if (role !== 'admin') throw new ForbiddenException('Only admins can update booking status');

    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!validStatuses.includes(status)) {
      throw new ForbiddenException('Invalid status');
    }

    const { data: existing } = await supabase.from('bookings').select('id').eq('id', id).single();
    if (!existing) throw new NotFoundException('Booking not found');

    const { data, error } = await supabase.from('bookings').update({ status }).eq('id', id).select().single();
    if (error) throw error;
    logger.audit('booking.status_changed', 'admin', { bookingId: id, status });

    if (status === 'completed') {
      try {
        await this.certificatesService.generateForBooking(id);
      } catch (e) {
        logger.audit('certificate.generation_failed', 'admin', { bookingId: id, error: String(e) });
      }
    }

    return data;
  }

  async addReview(studentId: string, bookingId: string, dto: { rating: number; comment?: string }) {
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('*, tutors!inner(user_id)')
      .eq('id', bookingId)
      .single();
    if (bookingError || !booking) throw new NotFoundException('Booking not found');
    if (booking.student_id !== studentId) throw new ForbiddenException('You can only review your own bookings');
    if (booking.status !== 'completed') throw new BadRequestException('Can only review completed bookings');

    const { data: existingReview } = await supabase.from('reviews').select('id').eq('booking_id', bookingId).maybeSingle();
    if (existingReview) throw new BadRequestException('Booking already has a review');

    const { data: tutor } = await supabase.from('tutors').select('id').eq('user_id', booking.tutors.user_id).single();
    const tutorId = tutor?.id || booking.tutor_id;

    const { data: review, error: insertError } = await supabase.from('reviews').insert({
      booking_id: bookingId,
      student_id: studentId,
      tutor_id: tutorId,
      course_id: booking.course_id || null,
      rating: dto.rating,
      comment: dto.comment || null,
    }).select().single();
    if (insertError) throw insertError;

    await this.recalcTutorRating(tutorId);
    logger.audit('review.created', studentId, { bookingId, tutorId, rating: dto.rating });
    return review;
  }

  private async recalcTutorRating(tutorId: string) {
    const { data: stats } = await supabase
      .from('reviews')
      .select('rating')
      .eq('tutor_id', tutorId)
      .not('is_hidden', 'eq', true);
    const ratings = (stats || []).map(r => r.rating);
    const avg = ratings.length > 0 ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : 0;
    await supabase.from('tutors').update({ rating: avg, review_count: ratings.length }).eq('id', tutorId);
  }
}
