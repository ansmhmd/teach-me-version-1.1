import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { supabase, getSupabaseAdmin } from '../../config/supabase';
import { logger } from '../../common/logger';
import { sanitizeText } from '../../common/sanitizer';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';

const ALLOWED_PROFILE_FIELDS = ['full_name', 'avatar_url', 'phone', 'bio', 'language'] as const;
const STRING_FIELDS = ['full_name', 'bio', 'phone'];

@Injectable()
export class UsersService {
  async getProfile(userId: string) {
    const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).single();
    if (error || !data) throw new NotFoundException('Profile not found');
    return data;
  }

  async updateProfile(userId: string, requesterId: string, requesterRole: string, updates: Record<string, any>) {
    if (userId !== requesterId && requesterRole !== 'admin') {
      throw new ForbiddenException('Cannot edit other users profiles');
    }

    const sanitized: Record<string, any> = {};
    for (const key of Object.keys(updates)) {
      if ((ALLOWED_PROFILE_FIELDS as readonly string[]).includes(key)) {
        const value = updates[key];
        if (typeof value === 'string' && (STRING_FIELDS as readonly string[]).includes(key)) {
          sanitized[key] = sanitizeText(value);
        } else {
          sanitized[key] = value;
        }
      }
    }

    if (requesterRole !== 'admin') {
      delete sanitized.role;
      delete sanitized.user_id;
      delete sanitized.id;
    }

    if (Object.keys(sanitized).length === 0) {
      throw new ForbiddenException('No valid fields to update');
    }

    if (sanitized.role && !['student', 'teacher', 'admin'].includes(sanitized.role)) {
      throw new ForbiddenException('Invalid role');
    }

    const { data, error } = await supabase.from('profiles').update(sanitized).eq('user_id', userId).select().single();
    if (error) throw error;
    logger.audit('profile.updated', userId, { fields: Object.keys(sanitized), updatedBy: requesterId });
    return data;
  }

  async listUsers(requesterRole: string, dto: OffsetPaginationDto) {
    if (requesterRole !== 'admin') throw new ForbiddenException('Only admins can list users');
    const admin = getSupabaseAdmin();
    return paginateOffset<any>(admin, 'profiles', dto);
  }
}
