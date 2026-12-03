import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { supabase } from '../../config/supabase';

@Injectable()
export class WishlistsService {
  async list(studentId: string) {
    const { data, error } = await supabase
      .from('wishlist_items')
      .select('*, courses(*)')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: data || [] };
  }

  async add(studentId: string, courseId: string) {
    const { data: course } = await supabase.from('courses').select('id').eq('id', courseId).single();
    if (!course) throw new NotFoundException('Course not found');

    const { data: existing } = await supabase
      .from('wishlist_items')
      .select('id')
      .eq('student_id', studentId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (existing) throw new ConflictException('Course already in wishlist');

    const { data, error } = await supabase
      .from('wishlist_items')
      .insert({ student_id: studentId, course_id: courseId })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async remove(id: string, studentId: string) {
    const { data: item } = await supabase
      .from('wishlist_items')
      .select('id')
      .eq('id', id)
      .eq('student_id', studentId)
      .single();

    if (!item) throw new NotFoundException('Wishlist item not found');

    const { error } = await supabase.from('wishlist_items').delete().eq('id', id);
    if (error) throw error;
    return { message: 'Removed from wishlist' };
  }
}
