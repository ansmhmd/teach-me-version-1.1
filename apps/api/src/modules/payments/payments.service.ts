import { BadRequestException, Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { supabase, getSupabaseAdmin } from '../../config/supabase';
import { logger } from '../../common/logger';
import { paginateOffset, OffsetPaginationDto } from '../../common/pagination.dto';
import { Response } from 'express';

@Injectable()
export class PaymentsService {
  async list(dto: OffsetPaginationDto, role: string) {
    if (role !== 'admin') throw new ForbiddenException();
    return paginateOffset<any>(supabase, 'payments', dto);
  }

  async mine(studentId: string, dto: OffsetPaginationDto) {
    const from = (dto.page - 1) * dto.limit;
    const to = dto.page * dto.limit - 1;
    const { data, count, error } = await supabase
      .from('payments')
      .select('*, bookings!inner(date, start_time, duration_minutes, total_price, status, tutors(name, subjects, hourly_rate))', { count: 'exact' })
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;
    return {
      data: data || [],
      meta: { total: count || 0, page: dto.page, limit: dto.limit, totalPages: Math.ceil((count || 0) / dto.limit), hasNextPage: dto.page < Math.ceil((count || 0) / dto.limit), hasPreviousPage: dto.page > 1 },
    };
  }

  async receipt(id: string, userId: string, role: string, res: Response) {
    const { data: payment, error } = await supabase
      .from('payments')
      .select('*, bookings!inner(id, date, start_time, duration_minutes, total_price, status, courses(title), tutors(id, name, subjects, hourly_rate)), profiles!inner(full_name)')
      .eq('id', id)
      .single();

    if (error || !payment) throw new NotFoundException('Payment not found');
    if (role !== 'admin' && payment.student_id !== userId) {
      logger.security('receipt.idor.attempt', { userId, paymentId: id });
      throw new ForbiddenException('You can only view your own receipts');
    }

    const booking = payment.bookings;
    const tutor = booking?.tutors;
    const methodLabels: Record<string, string> = { ccp: 'CCP', baridimob: 'BaridiMob', chargily: 'Chargily' };
    const statusLabels: Record<string, string> = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };
    const amount = Number(payment.amount || 0).toLocaleString('en-US');
    const dateStr = new Date(payment.created_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Receipt ${payment.id.slice(0, 8).toUpperCase()}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f3f4f6; color: #111827; padding: 40px 16px; }
  .receipt { max-width: 640px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
  .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; padding: 28px 32px; }
  .header h1 { font-size: 20px; font-weight: 700; }
  .header p { opacity: .85; font-size: 13px; margin-top: 4px; }
  .body { padding: 28px 32px; }
  .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #e5e7eb; font-size: 14px; }
  .row:last-child { border-bottom: none; }
  .row .label { color: #6b7280; }
  .row .value { font-weight: 600; text-align: right; max-width: 60%; }
  .total { background: #eef2ff; margin: 16px -32px -28px; padding: 18px 32px; display: flex; justify-content: space-between; font-weight: 700; font-size: 17px; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .approved { background: #dcfce7; color: #15803d; }
  .pending { background: #fef3c7; color: #b45309; }
  .rejected { background: #fee2e2; color: #b91c1c; }
  .footer { text-align: center; color: #9ca3af; font-size: 11px; padding: 16px 32px; }
  .print-btn { display: block; margin: 20px auto 0; padding: 10px 28px; background: #4f46e5; color: #fff; border: none; border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } .receipt { box-shadow: none; border: 1px solid #e5e7eb; } .print-btn { display: none; } }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  <div class="receipt">
    <div class="header">
      <h1>Payment Receipt</h1>
      <p>Teach Me Platform &middot; Receipt #${payment.id.slice(0, 8).toUpperCase()}</p>
    </div>
    <div class="body">
      <div class="row"><span class="label">Student</span><span class="value">${this.escapeHtml(payment.profiles?.full_name || 'Student')}</span></div>
      <div class="row"><span class="label">Tutor</span><span class="value">${this.escapeHtml(tutor?.name || 'N/A')}</span></div>
      ${booking?.courses?.title ? `<div class="row"><span class="label">Course</span><span class="value">${this.escapeHtml(booking.courses.title)}</span></div>` : ''}
      <div class="row"><span class="label">Session Date</span><span class="value">${booking?.date || 'N/A'} at ${booking?.start_time || ''}</span></div>
      <div class="row"><span class="label">Duration</span><span class="value">${booking?.duration_minutes || 0} minutes</span></div>
      <div class="row"><span class="label">Payment Method</span><span class="value">${methodLabels[payment.method] || payment.method}</span></div>
      <div class="row"><span class="label">Transaction ID</span><span class="value">${this.escapeHtml(payment.transaction_id || '—')}</span></div>
      <div class="row"><span class="label">Issued On</span><span class="value">${dateStr}</span></div>
      <div class="row"><span class="label">Status</span><span class="value"><span class="badge ${payment.status}">${statusLabels[payment.status] || payment.status}</span></span></div>
    </div>
    <div class="total"><span>Total Paid</span><span>${amount} DZD</span></div>
    <div class="footer">This is an electronic receipt generated by the Teach Me platform.</div>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  private escapeHtml(value: string): string {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async create(studentId: string, payment: { booking_id: string; amount: number; method: string; transaction_id?: string; receipt_url?: string }) {
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('student_id, status, total_price')
      .eq('id', payment.booking_id)
      .single();

    if (bookingError || !booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.student_id !== studentId) {
      logger.security('payment.idor.attempt', { studentId, bookingId: payment.booking_id, actualOwner: booking.student_id });
      throw new ForbiddenException('You can only pay for your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new ForbiddenException('Cannot pay for a cancelled booking');
    }

    // The amount must come from the booking, never from an untrusted client.
    if (
      typeof booking.total_price !== 'number' ||
      !Number.isFinite(booking.total_price) ||
      Math.abs(payment.amount - booking.total_price) > 0.01
    ) {
      logger.security('payment.amount_mismatch', {
        studentId,
        bookingId: payment.booking_id,
        submitted: payment.amount,
        expected: booking.total_price,
      });
      throw new BadRequestException('The amount must match the booking price');
    }

    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id')
      .eq('booking_id', payment.booking_id)
      .single();

    if (existingPayment) {
      throw new ForbiddenException('Payment already exists for this booking');
    }

    const { data, error } = await supabase.from('payments').insert({
      booking_id: payment.booking_id,
      student_id: studentId,
      amount: payment.amount,
      method: payment.method,
      transaction_id: payment.transaction_id || null,
      receipt_url: payment.receipt_url || null,
      status: 'pending',
    }).select().single();
    if (error) throw error;
    logger.audit('payment.created', studentId, { paymentId: data.id, method: payment.method, bookingId: payment.booking_id });
    return data;
  }

  async verify(id: string, status: 'approved' | 'rejected', role: string) {
    if (role !== 'admin') throw new ForbiddenException('Only admins can verify payments');
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.from('payments').update({ status }).eq('id', id).select().single();
    if (error) throw error;
    logger.audit('payment.verified', 'admin', { paymentId: id, status });
    return data;
  }
}
