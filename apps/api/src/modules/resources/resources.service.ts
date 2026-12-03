import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { logger } from '../../common/logger';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { sanitizeText, sanitizeSearchQuery } from '../../common/sanitizer';

const RESOURCE_TEXT_FIELDS = ['title', 'title_ar', 'description', 'description_ar', 'category', 'type'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'audio/mpeg',
];
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100MB

@Injectable()
export class ResourcesService {
  async findAll(query: OffsetPaginationDto & { type?: string; category?: string; search?: string; includeInactive?: string }, role: string) {
    const filters: Record<string, any> = {};
    if (role !== 'admin') filters.is_active = true;
    if (query.type) filters.type = sanitizeText(query.type);
    if (query.category) filters.category = sanitizeText(query.category);
    if (query.includeInactive === 'true' && role === 'admin') delete filters.is_active;

    if (query.search) {
      const safeSearch = sanitizeSearchQuery(query.search);
      const { page, limit } = query;
      const offset = (page - 1) * limit;
      const searchFilter = `title.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`;

      let countQuery = supabase.from('resources').select('*', { count: 'exact', head: true }).or(searchFilter);
      let dataQuery = supabase.from('resources').select('*').or(searchFilter).order('created_at', { ascending: false }).range(offset, offset + limit - 1);

      for (const [key, value] of Object.entries(filters)) {
        countQuery = countQuery.eq(key, value);
        dataQuery = dataQuery.eq(key, value);
      }

      const [{ count }, { data, error }] = await Promise.all([countQuery, dataQuery]);
      if (error) throw error;

      return {
        data: (data || []) as any[],
        meta: {
          total: count || 0, page, limit,
          totalPages: Math.ceil((count || 0) / limit),
          hasNextPage: page * limit < (count || 0),
          hasPreviousPage: page > 1,
        },
      };
    }

    return paginateOffset<any>(supabase, 'resources', query, Object.keys(filters).length ? filters : undefined);
  }

  async findOne(id: string) {
    const { data, error } = await supabase.from('resources').select('*').eq('id', id).single();
    if (error || !data) throw new NotFoundException('Resource not found');
    return data;
  }

  async create(dto: Record<string, any>, userId: string) {
    const sanitized: Record<string, any> = { created_by: userId, is_active: true };
    for (const [key, value] of Object.entries(dto)) {
      if (typeof value === 'string' && RESOURCE_TEXT_FIELDS.includes(key)) {
        sanitized[key] = sanitizeText(value);
      } else if (value !== undefined && value !== null) {
        sanitized[key] = value;
      }
    }

    const { data, error } = await supabase.from('resources').insert(sanitized).select().single();
    if (error) throw error;
    logger.info('Resource created', { resourceId: data.id, userId });
    return data;
  }

  async update(id: string, dto: Record<string, any>) {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(dto)) {
      if (typeof value === 'string' && RESOURCE_TEXT_FIELDS.includes(key)) {
        sanitized[key] = sanitizeText(value);
      } else if (value !== undefined && value !== null) {
        sanitized[key] = value;
      }
    }

    const { data, error } = await supabase.from('resources').update(sanitized).eq('id', id).select().single();
    if (error) throw error;
    if (!data) throw new NotFoundException('Resource not found');
    return data;
  }

  async softDelete(id: string) {
    const { error } = await supabase.from('resources').update({ is_active: false }).eq('id', id);
    if (error) throw error;
    logger.info('Resource soft-deleted', { resourceId: id });
  }

  async validateUpload(contentType: string, fileName: string, fileSize?: number) {
    if (!ALLOWED_MIME_TYPES.includes(contentType)) {
      throw new BadRequestException(`File type "${contentType}" is not allowed. Allowed: PDF, DOC, DOCX, PPT, PPTX, TXT, JPEG, PNG, WEBP, MP4, MP3`);
    }

    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    const dangerousExtensions = ['exe', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'msi', 'com', 'scr', 'pif', 'hta', 'cpl'];
    if (dangerousExtensions.includes(ext)) {
      throw new BadRequestException(`File extension ".${ext}" is not allowed`);
    }

    if (fileName.length > 255) {
      throw new BadRequestException('File name too long (max 255 characters)');
    }

    if (/[<>"|?*\x00-\x1f]/.test(fileName)) {
      throw new BadRequestException('File name contains invalid characters');
    }

    if (fileSize !== undefined && fileSize > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(`File size exceeds maximum limit of ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB`);
    }

    return true;
  }

  async getUploadUrl(contentType: string, fileName: string, fileSize?: number) {
    await this.validateUpload(contentType, fileName, fileSize);

    const safeFileName = sanitizeText(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${Date.now()}_${safeFileName}`;

    const { data, error } = await supabase.storage.from('resources').createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;
    return { signedUrl: data.signedUrl, path: data.path };
  }

  async setBookingResource(bookingId: string, resourceId: string | null, userId: string, role: string) {
    const { data: booking } = await supabase.from('bookings').select('student_id, tutor_id').eq('id', bookingId).single();
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.student_id !== userId && booking.tutor_id !== userId && role !== 'admin') {
      throw new ForbiddenException('Not authorized to modify this booking');
    }
    const { data, error } = await supabase.from('bookings').update({ resource_id: resourceId }).eq('id', bookingId).select().single();
    if (error) throw error;
    return data;
  }
}
