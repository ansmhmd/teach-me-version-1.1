import { Injectable, NotFoundException } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { logger } from '../../common/logger';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { sanitizeText } from '../../common/sanitizer';

const COURSE_TEXT_FIELDS = ['title', 'title_ar', 'description', 'description_ar', 'category', 'level', 'language'];

@Injectable()
export class CoursesService {
  async list(dto: OffsetPaginationDto, filters?: Record<string, any>, role?: string) {
    const defaultFilters = role === 'admin' ? filters : { ...filters, ...(filters?.showAll ? {} : {}) };
    return paginateOffset<any>(supabase, 'courses', dto, defaultFilters);
  }

  async getById(id: string) {
    const { data: course, error } = await supabase.from('courses').select('*, tutors(*)').eq('id', id).single();
    if (error || !course) throw new NotFoundException('Course not found');

    const { data: sections } = await supabase
      .from('course_sections')
      .select('*, course_materials(*)')
      .eq('course_id', id)
      .order('sort_order', { ascending: true });

    const { data: related } = await supabase
      .from('courses')
      .select('id, title, title_ar, price, category, date, tutor_name')
      .eq('category', course.category)
      .neq('id', id)
      .limit(4);

    return { ...course, sections: sections || [], related_courses: related || [] };
  }

  async create(course: Record<string, any>) {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(course)) {
      if (typeof value === 'string' && COURSE_TEXT_FIELDS.includes(key)) {
        sanitized[key] = sanitizeText(value);
      } else if (key === 'price' && typeof value === 'number') {
        sanitized[key] = Math.max(0, value);
      } else if (key === 'duration_weeks' && typeof value === 'number') {
        sanitized[key] = Math.max(1, Math.floor(value));
      } else if (Array.isArray(value)) {
        sanitized[key] = value.map(v => typeof v === 'string' ? sanitizeText(v) : v);
      } else if (value !== undefined && value !== null) {
        sanitized[key] = value;
      }
    }

    const { data, error } = await supabase.from('courses').insert(sanitized).select().single();
    if (error) throw error;
    logger.info('Course created', { courseId: data.id });
    return data;
  }

  async update(id: string, updates: Record<string, any>) {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (typeof value === 'string' && COURSE_TEXT_FIELDS.includes(key)) {
        sanitized[key] = sanitizeText(value);
      } else if (key === 'price' && typeof value === 'number') {
        sanitized[key] = Math.max(0, value);
      } else if (value !== undefined && value !== null) {
        sanitized[key] = value;
      }
    }

    if (Object.keys(sanitized).length === 0) throw new NotFoundException('No valid fields to update');

    const { data, error } = await supabase.from('courses').update(sanitized).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  async delete(id: string) {
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) throw error;
    logger.info('Course deleted', { courseId: id });
  }
}
