import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { Question, Message } from '../../shared/types';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || '',
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
);

interface UseRealtimeQuestionsOptions {
  tutorId?: string;
  studentId?: string;
  enabled?: boolean;
}

export function useRealtimeQuestions({ tutorId, studentId, enabled = true }: UseRealtimeQuestionsOptions) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function init() {
      setLoading(true);
      try {
        let query = supabase.from('questions').select('*');
        
        if (tutorId) query = query.eq('tutor_id', tutorId);
        if (studentId) query = query.eq('student_id', studentId);
        
        query = query.order('created_at', { ascending: false }).limit(100);
        
        const { data, error: fetchError } = await query;
        if (fetchError) throw fetchError;
        if (mounted) setQuestions(data || []);
      } catch (err: any) {
        if (mounted) setError(err?.message || 'Failed to load questions');
      } finally {
        if (mounted) setLoading(false);
      }

      channel = supabase
        .channel('questions_realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'questions',
            filter: tutorId ? `tutor_id=eq.${tutorId}` : studentId ? `student_id=eq.${studentId}` : undefined,
          },
          (payload) => {
            if (!mounted) return;
            
            if (payload.eventType === 'INSERT') {
              const newQuestion = payload.new as Question;
              setQuestions(prev => [newQuestion, ...prev.filter(q => q.id !== newQuestion.id)]);
            } else if (payload.eventType === 'UPDATE') {
              const updatedQuestion = payload.new as Question;
              setQuestions(prev => prev.map(q => q.id === updatedQuestion.id ? updatedQuestion : q));
            } else if (payload.eventType === 'DELETE') {
              const deletedQuestion = payload.old as Question;
              setQuestions(prev => prev.filter(q => q.id !== deletedQuestion.id));
            }
          }
        )
        .subscribe();
    }

    init();

    return () => {
      mounted = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [tutorId, studentId, enabled]);

  return { questions, loading, error };
}

export function useRealtimeBookings(userId: string, role: 'student' | 'teacher', enabled = true) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !userId) return;

    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function init() {
      setLoading(true);
      try {
        let query = supabase.from('bookings').select('*');
        
        if (role === 'student') query = query.eq('student_id', userId);
        else if (role === 'teacher') {
          const { data: tutor } = await supabase.from('tutors').select('id').eq('user_id', userId).single();
          if (tutor) query = query.eq('tutor_id', tutor.id);
        }
        
        query = query.order('created_at', { ascending: false }).limit(50);
        
        const { data, error: fetchError } = await query;
        if (fetchError) throw fetchError;
        if (mounted) setBookings(data || []);
      } catch (err: any) {
        if (mounted) setError(err?.message || 'Failed to load bookings');
      } finally {
        if (mounted) setLoading(false);
      }

      channel = supabase
        .channel('bookings_realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'bookings',
            filter: role === 'student' ? `student_id=eq.${userId}` : undefined,
          },
          (payload) => {
            if (!mounted) return;
            
            if (payload.eventType === 'INSERT') {
              const newBooking = payload.new;
              setBookings(prev => [newBooking, ...prev.filter(b => b.id !== newBooking.id)]);
            } else if (payload.eventType === 'UPDATE') {
              const updatedBooking = payload.new;
              setBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
            } else if (payload.eventType === 'DELETE') {
              const deletedBooking = payload.old;
              setBookings(prev => prev.filter(b => b.id !== deletedBooking.id));
            }
          }
        )
        .subscribe();

      if (role === 'teacher') {
        const { data: tutor } = await supabase.from('tutors').select('id').eq('user_id', userId).single();
        if (tutor) {
          channel = supabase
            .channel('bookings_realtime_teacher')
            .on(
              'postgres_changes',
              {
                event: '*',
                schema: 'public',
                table: 'bookings',
                filter: `tutor_id=eq.${tutor.id}`,
              },
              (payload) => {
                if (!mounted) return;
                if (payload.eventType === 'INSERT') {
                  const newBooking = payload.new;
                  setBookings(prev => [newBooking, ...prev.filter(b => b.id !== newBooking.id)]);
                } else if (payload.eventType === 'UPDATE') {
                  const updatedBooking = payload.new;
                  setBookings(prev => prev.map(b => b.id === updatedBooking.id ? updatedBooking : b));
                } else if (payload.eventType === 'DELETE') {
                  const deletedBooking = payload.old;
                  setBookings(prev => prev.filter(b => b.id !== deletedBooking.id));
                }
              }
            )
            .subscribe();
        }
      }
    }

    init();

    return () => {
      mounted = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [userId, role, enabled]);

  return { bookings, loading, error };
}

export function useRealtimeMessages(conversationId: string | undefined, enabled = true) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!conversationId || !enabled) return;

    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function init() {
      setLoading(true);
      try {
        const { data, error: fetchError } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true })
          .limit(200);
        if (fetchError) throw fetchError;
        if (mounted) setMessages(data || []);
      } catch (err: any) {
        if (mounted) setError(err?.message || 'Failed to load messages');
      } finally {
        if (mounted) setLoading(false);
      }

      channel = supabase
        .channel(`messages_${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            if (!mounted) return;
            const newMessage = payload.new as Message;
            setMessages(prev => [...prev.filter(m => m.id !== newMessage.id), newMessage]);
          }
        )
        .subscribe();
    }

    init();

    return () => {
      mounted = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [conversationId, enabled]);

  return { messages, loading, error };
}