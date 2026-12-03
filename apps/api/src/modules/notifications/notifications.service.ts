import { Injectable } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { paginateOffset, CursorPaginationDto } from '../../common/pagination.dto';

@Injectable()
export class NotificationsService {
  async listForUser(userId: string, dto: CursorPaginationDto) {
    let query = supabase.from('notifications').select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(dto.limit);

    if (dto.cursor) {
      query = query.lt('created_at', dto.cursor);
    }

    const { data, error } = await query;
    if (error) throw error;

    const result = data || [];
    const nextCursor = result.length === dto.limit ? result[result.length - 1].created_at : undefined;

    return {
      data: result,
      meta: { limit: dto.limit, hasNextPage: !!nextCursor, nextCursor },
    };
  }

  async markRead(id: string, userId: string) {
    const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id).eq('user_id', userId);
    if (error) throw error;
  }

  async markAllRead(userId: string) {
    const { error } = await supabase.from('notifications').update({ read: true }).eq('user_id', userId).is('read', false);
    if (error) throw error;
  }
}
