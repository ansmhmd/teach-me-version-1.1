import { Injectable, NotFoundException } from '@nestjs/common';
import { supabase } from '../../config/supabase';

@Injectable()
export class ChatService {
  async getOrCreateConversation(studentId: string, tutorUserId: string) {
    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .eq('student_id', studentId)
      .eq('tutor_id', tutorUserId)
      .maybeSingle();

    if (existing) return existing;

    const { data, error } = await supabase
      .from('conversations')
      .insert({ student_id: studentId, tutor_id: tutorUserId })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async listConversations(userId: string) {
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`student_id.eq.${userId},tutor_id.eq.${userId}`)
      .order('updated_at', { ascending: false });
    if (error) throw error;

    const convs = conversations || [];
    if (convs.length === 0) return { data: [] };

    const userIds = [...new Set(convs.flatMap(c => [c.student_id, c.tutor_id]))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name, avatar_url')
      .in('user_id', userIds);

    const profileMap: Record<string, { full_name: string; avatar_url?: string }> = {};
    (profiles || []).forEach(p => { profileMap[p.user_id] = p; });

    const results = await Promise.all(
      convs.map(async c => {
        const { data: lastMessage } = await supabase
          .from('messages')
          .select('id, content, created_at, sender_id, is_read')
          .eq('conversation_id', c.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        return {
          ...c,
          student_profile: profileMap[c.student_id] || null,
          tutor_profile: profileMap[c.tutor_id] || null,
          last_message: lastMessage || null,
        };
      })
    );

    return { data: results };
  }

  async listMessages(conversationId: string, userId: string, limit = 100) {
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .or(`student_id.eq.${userId},tutor_id.eq.${userId}`)
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) throw new NotFoundException('Conversation not found');

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (error) throw error;
    return { data: data || [] };
  }

  async sendMessage(conversationId: string, senderId: string, content: string) {
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .or(`student_id.eq.${senderId},tutor_id.eq.${senderId}`)
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) throw new NotFoundException('Conversation not found');

    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: senderId, content })
      .select()
      .single();
    if (error) throw error;

    await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
    return data;
  }

  async markAsRead(conversationId: string, userId: string) {
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .or(`student_id.eq.${userId},tutor_id.eq.${userId}`)
      .eq('id', conversationId)
      .maybeSingle();

    if (!conv) throw new NotFoundException('Conversation not found');

    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId);
    if (error) throw error;
    return { message: 'Marked as read' };
  }
}
