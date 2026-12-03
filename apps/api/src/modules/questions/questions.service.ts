import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { supabase } from '../../config/supabase';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { sanitizeText } from '../../common/sanitizer';

@Injectable()
export class QuestionsService {
  async list(dto: OffsetPaginationDto, tutorId?: string) {
    if (tutorId) {
      const { data: tutorProfile } = await supabase
        .from('tutors')
        .select('id')
        .eq('user_id', tutorId)
        .single();

      if (tutorProfile) {
        return paginateOffset<any>(supabase, 'questions', dto, { tutor_id: tutorProfile.id });
      }
    }
    return paginateOffset<any>(supabase, 'questions', dto, tutorId ? { tutor_id: tutorId } : undefined);
  }

  async create(studentId: string, question: { tutor_id: string; subject: string; question: string }) {
    const { data: tutor } = await supabase
      .from('tutors')
      .select('id')
      .eq('id', question.tutor_id)
      .single();

    if (!tutor) {
      throw new NotFoundException('Tutor not found');
    }

    const { data, error } = await supabase.from('questions').insert({
      tutor_id: question.tutor_id,
      subject: sanitizeText(question.subject),
      question: sanitizeText(question.question),
      student_id: studentId,
      is_answered: false,
    }).select().single();
    if (error) throw error;
    return data;
  }

  async answer(id: string, userId: string, answer: string) {
    const { data: question } = await supabase
      .from('questions')
      .select('id, tutor_id')
      .eq('id', id)
      .single();

    if (!question) throw new NotFoundException('Question not found');

    const { data: tutorProfile } = await supabase
      .from('tutors')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (!tutorProfile || tutorProfile.id !== question.tutor_id) {
      throw new ForbiddenException('You can only answer questions assigned to you');
    }

    const { data, error } = await supabase.from('questions').update({
      answer: sanitizeText(answer), is_answered: true, answered_at: new Date().toISOString(),
    }).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }
}
