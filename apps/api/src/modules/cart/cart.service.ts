import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { supabase, getSupabaseAdmin } from '../../config/supabase';
import { logger } from '../../common/logger';

interface CartItemInput {
  course_id: string;
  quantity?: number;
  booking_date?: string;
  start_time?: string;
}

interface CheckoutInput {
  payment_method: 'ccp' | 'baridimob' | 'chargily';
  transaction_id?: string;
  receipt_url?: string;
  idempotency_key?: string;
}

export interface CartResponse {
  id: string | null;
  items: any[];
  count: number;
  total: number;
}

@Injectable()
export class CartService {
  async getCart(userId: string): Promise<CartResponse> {
    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (!cart) {
      return { id: null, items: [], count: 0, total: 0 };
    }

    const { data: items, error } = await supabase
      .from('cart_items')
      .select('*, courses(id, title, title_ar, date, time, duration, price, category, tutor_id), tutors(id, name, name_ar, hourly_rate, subjects)')
      .eq('cart_id', cart.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const rows = items || [];
    const total = rows.reduce((sum, item) => sum + Number(item.unit_price) * (item.quantity || 1), 0);
    return { id: cart.id, items: rows, count: rows.length, total };
  }

  async addItem(userId: string, input: CartItemInput) {
    const quantity = Math.max(1, Math.floor(input.quantity || 1));

    const { data: course } = await supabase
      .from('courses')
      .select('id, tutor_id, price, is_published')
      .eq('id', input.course_id)
      .single();

    if (!course) throw new NotFoundException('Course not found');
    if (!course.is_published) throw new BadRequestException('Course is not available');

    const cart = await this.ensureCart(userId);

    const { data: existing } = await supabase
      .from('cart_items')
      .select('id')
      .eq('cart_id', cart.id)
      .eq('course_id', input.course_id)
      .maybeSingle();

    if (existing) {
      const { error: updateError } = await supabase
        .from('cart_items')
        .update({
          quantity: quantity,
          booking_date: input.booking_date || null,
          start_time: input.start_time || null,
        })
        .eq('id', existing.id);
      if (updateError) throw updateError;
      logger.audit('cart.item_updated', userId, { itemId: existing.id, courseId: input.course_id });
      return this.getCart(userId);
    }

    const { data, error } = await supabase
      .from('cart_items')
      .insert({
        cart_id: cart.id,
        course_id: input.course_id,
        tutor_id: course.tutor_id,
        unit_price: Number(course.price) || 0,
        quantity,
        booking_date: input.booking_date || null,
        start_time: input.start_time || null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') throw new ConflictException('Course already in cart');
      throw error;
    }

    logger.audit('cart.item_added', userId, { itemId: data.id, courseId: input.course_id });
    return this.getCart(userId);
  }

  async updateItem(userId: string, itemId: string, input: Partial<CartItemInput>) {
    const item = await this.getOwnedItem(userId, itemId);

    const patch: Record<string, any> = {};
    if (input.quantity !== undefined) patch.quantity = Math.max(1, Math.floor(input.quantity));
    if (input.booking_date !== undefined) patch.booking_date = input.booking_date || null;
    if (input.start_time !== undefined) patch.start_time = input.start_time || null;

    if (Object.keys(patch).length === 0) throw new BadRequestException('No valid fields to update');

    const { error } = await supabase.from('cart_items').update(patch).eq('id', item.id);
    if (error) throw error;

    logger.audit('cart.item_updated', userId, { itemId: item.id });
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const item = await this.getOwnedItem(userId, itemId);

    const { error } = await supabase.from('cart_items').delete().eq('id', item.id);
    if (error) throw error;

    logger.audit('cart.item_removed', userId, { itemId: item.id });
    return this.getCart(userId);
  }

  async checkout(userId: string, input: CheckoutInput) {
    // The database transaction creates bookings + payments, decrements seats and
    // clears the cart atomically. A request key makes retries safe.
    const requestKey = `${userId}:${input.idempotency_key || input.transaction_id || randomUUID()}`;
    const { data, error } = await getSupabaseAdmin().rpc('checkout_cart', {
      p_user_id: userId,
      p_payment_method: input.payment_method,
      p_transaction_id: input.transaction_id || null,
      p_receipt_url: input.receipt_url || null,
      p_request_key: requestKey,
    });

    if (error) {
      if (error.message?.includes('Cart is empty')) {
        throw new BadRequestException('Cart is empty');
      }
      if (error.message?.includes('No seats left')) {
        throw new ConflictException('No seats left for one of your courses');
      }
      logger.error('cart.checkout_failed', { userId, message: error.message });
      throw error;
    }

    const result = (Array.isArray(data) ? data[0] : data) as {
      bookings: string[];
      payments: string[];
      total: number;
    } | null;

    if (!result) throw new BadRequestException('Checkout could not be completed');

    logger.audit('cart.checkout', userId, {
      bookings: result.bookings.length,
      payments: result.payments.length,
      total: result.total,
      idempotencyKey: requestKey,
    });

    return result;
  }

  private async ensureCart(userId: string) {
    const { data: existing } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) return existing;

    const { data: created, error } = await supabase
      .from('carts')
      .insert({ user_id: userId })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        const { data: re } = await supabase.from('carts').select('id').eq('user_id', userId).single();
        return re!;
      }
      throw error;
    }

    return created;
  }

  private async getOwnedItem(userId: string, itemId: string) {
    const { data: item, error } = await supabase
      .from('cart_items')
      .select('id, cart_id')
      .eq('id', itemId)
      .single();

    if (error || !item) throw new NotFoundException('Cart item not found');

    const { data: cart } = await supabase
      .from('carts')
      .select('id')
      .eq('id', item.cart_id)
      .eq('user_id', userId)
      .maybeSingle();

    if (!cart) throw new NotFoundException('Cart item not found');

    return item;
  }
}