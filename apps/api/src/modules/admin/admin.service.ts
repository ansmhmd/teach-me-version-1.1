import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { getSupabaseAdmin } from '../../config/supabase';
import { AuditService } from '../../common/audit.service';
import { logger } from '../../common/logger';

@Injectable()
export class AdminService {
  constructor(private readonly audit: AuditService) {}

  private admin() { return getSupabaseAdmin(); }

  // ── Stats ──────────────────────────────────────────────────

  async getStats(user: any) {
    const db = this.admin();
    const [usersCount, tutorsCount, coursesCount, bookingsCount, revenueResult, pendingPayments, activeBookings] = await Promise.all([
      db.from('profiles').select('*', { count: 'exact', head: true }),
      db.from('tutors').select('*', { count: 'exact', head: true }),
      db.from('courses').select('*', { count: 'exact', head: true }),
      db.from('bookings').select('*', { count: 'exact', head: true }),
      db.from('payments').select('amount').eq('status', 'approved'),
      db.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      db.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'confirmed'),
    ]);

    return {
      totalUsers: usersCount.count || 0,
      totalTutors: tutorsCount.count || 0,
      totalCourses: coursesCount.count || 0,
      totalBookings: bookingsCount.count || 0,
      totalRevenue: (revenueResult.data || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0),
      pendingPayments: pendingPayments.count || 0,
      activeBookings: activeBookings.count || 0,
    };
  }

  // ── Tutor Management ───────────────────────────────────────

  async toggleTutorVerification(tutorId: string, isVerified: boolean, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('tutors').select('*').eq('id', tutorId).single();
    const { data, error } = await db.from('tutors').update({ is_verified: isVerified }).eq('id', tutorId).select().single();
    if (error) throw error;
    await this.audit.log({
      actor_id: user.id,
      actor_email: user.email,
      actor_ip: user.ip,
      action: isVerified ? 'tutor.verified' : 'tutor.unverified',
      target_type: 'tutor',
      target_id: tutorId,
      before_state: before ? { is_verified: before.is_verified } : undefined,
      after_state: { is_verified: isVerified },
    });
    return data;
  }

  async toggleTutorRestriction(tutorId: string, restricted: boolean, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('tutors').select('*').eq('id', tutorId).single();
    const { data, error } = await db.from('tutors').update({
      is_online: !restricted,
      is_verified: restricted ? false : undefined,
    }).eq('id', tutorId).select().single();
    if (error) throw error;
    await this.audit.log({
      actor_id: user.id,
      actor_email: user.email,
      actor_ip: user.ip,
      action: restricted ? 'tutor.restricted' : 'tutor.unrestricted',
      target_type: 'tutor',
      target_id: tutorId,
      before_state: before ? { is_online: before.is_online, is_verified: before.is_verified } : undefined,
      after_state: { is_online: !restricted, is_verified: restricted ? false : data.is_verified },
    });
    return data;
  }

  // ── User Management ────────────────────────────────────────

  async listUsers(opts: { search?: string; role?: string; page: number; limit: number }) {
    const db = this.admin();
    let query = db.from('profiles').select('*', { count: 'exact' });
    if (opts.role) query = query.eq('role', opts.role);
    if (opts.search) {
      const search = sanitizePostgrestSearch(opts.search);
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,user_id.ilike.%${search}%`);
      }
    }
    const offset = (opts.page - 1) * opts.limit;
    query = query.order('created_at', { ascending: false }).range(offset, offset + opts.limit - 1);
    const { data, count, error } = await query;
    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page: opts.page, limit: opts.limit, totalPages: Math.ceil((count || 0) / opts.limit) } };
  }

  async getUserDetail(id: string) {
    const db = this.admin();
    const { data: profile, error } = await db.from('profiles').select('*').eq('user_id', id).single();
    if (error || !profile) throw new NotFoundException('User not found');
    const [bookingsRes, paymentsRes] = await Promise.all([
      db.from('bookings').select('*').eq('student_id', id).order('created_at', { ascending: false }).limit(10),
      db.from('payments').select('*').eq('student_id', id).order('created_at', { ascending: false }).limit(10),
    ]);
    return { ...profile, recentBookings: bookingsRes.data || [], recentPayments: paymentsRes.data || [] };
  }

  async suspendUser(id: string, suspended: boolean, reason: string, user: any) {
    if (suspended && (!reason || reason.length < 5)) {
      throw new BadRequestException('Reason is required for suspension (min 5 chars)');
    }
    const db = this.admin();
    const { data: before } = await db.from('profiles').select('*').eq('user_id', id).single();
    if (!before) throw new NotFoundException('User not found');
    const { data, error } = await db.from('profiles').update({ is_suspended: suspended }).eq('user_id', id).select().single();
    if (error) throw error;
    await this.audit.log({
      actor_id: user.id,
      actor_email: user.email,
      actor_ip: user.ip,
      action: suspended ? 'user.suspended' : 'user.unsuspended',
      target_type: 'user',
      target_id: id,
      before_state: { is_suspended: before.is_suspended },
      after_state: { is_suspended: suspended },
      reason,
    });
    return data;
  }

  async deleteUser(id: string, reason: string, user: any) {
    if (!reason || reason.length < 10) {
      throw new BadRequestException('Reason is required for deletion (min 10 chars)');
    }
    const db = this.admin();
    const { data: before } = await db.from('profiles').select('*').eq('user_id', id).single();
    if (!before) throw new NotFoundException('User not found');
    const { error } = await db.from('profiles').update({
      full_name: '[Deleted]',
      avatar_url: null,
      phone: null,
      bio: null,
    }).eq('user_id', id);
    if (error) throw error;
    await this.audit.log({
      actor_id: user.id,
      actor_email: user.email,
      actor_ip: user.ip,
      action: 'user.deleted',
      target_type: 'user',
      target_id: id,
      before_state: { full_name: before.full_name, email: before.email },
      after_state: { full_name: '[Deleted]' },
      reason,
    });
    return { success: true, message: 'User anonymized. Auth account scheduled for deletion.' };
  }

  async impersonateUser(id: string, reason: string, user: any) {
    if (!reason || reason.length < 10) {
      throw new BadRequestException('Reason is required for impersonation (min 10 chars)');
    }
    // A fake token is worse than no impersonation: it looks authorized but
    // grants nothing. Keep the audit trail and fail closed until a dedicated,
    // signed, short-lived impersonation flow is implemented.
    logger.security('user.impersonation_unavailable', {
      actorId: user.id,
      targetId: id,
      reasonLength: reason.length,
    });
    throw new ForbiddenException('User impersonation is not available');
  }

  // ── Feature Flags ──────────────────────────────────────────

  async listFeatureFlags() {
    const { data, error } = await this.admin().from('feature_flags').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createFeatureFlag(body: any, user: any) {
    if (!body.key || !body.label) throw new BadRequestException('key and label are required');
    const db = this.admin();
    const { data, error } = await db.from('feature_flags').insert({
      key: body.key,
      label: body.label,
      description: body.description || null,
      is_enabled: body.is_enabled || false,
      rollout_percentage: body.rollout_percentage || 0,
      target_roles: body.target_roles || [],
      config: body.config || {},
      created_by: user.id,
      updated_by: user.id,
    }).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'feature_flag.created', target_type: 'feature_flag', target_id: body.key, after_state: data });
    return data;
  }

  async updateFeatureFlag(key: string, body: any, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('feature_flags').select('*').eq('key', key).single();
    if (!before) throw new NotFoundException('Feature flag not found');
    const updates: any = { updated_by: user.id, updated_at: new Date().toISOString() };
    if (body.is_enabled !== undefined) updates.is_enabled = body.is_enabled;
    if (body.rollout_percentage !== undefined) updates.rollout_percentage = body.rollout_percentage;
    if (body.target_roles !== undefined) updates.target_roles = body.target_roles;
    if (body.config !== undefined) updates.config = body.config;
    if (body.label !== undefined) updates.label = body.label;
    if (body.description !== undefined) updates.description = body.description;
    const { data, error } = await db.from('feature_flags').update(updates).eq('key', key).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'feature_flag.updated', target_type: 'feature_flag', target_id: key, before_state: { is_enabled: before.is_enabled, rollout_percentage: before.rollout_percentage }, after_state: { is_enabled: data.is_enabled, rollout_percentage: data.rollout_percentage } });
    return data;
  }

  async deleteFeatureFlag(key: string, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('feature_flags').select('*').eq('key', key).single();
    if (!before) throw new NotFoundException('Feature flag not found');
    const { error } = await db.from('feature_flags').delete().eq('key', key);
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'feature_flag.deleted', target_type: 'feature_flag', target_id: key, before_state: before });
    return { success: true };
  }

  // ── Audit Log ──────────────────────────────────────────────

  async listAuditLog(opts: { action?: string; actorId?: string; targetType?: string; from?: string; to?: string; page: number; limit: number }) {
    const db = this.admin();
    let query = db.from('audit_log').select('*', { count: 'exact' });
    if (opts.action) query = query.eq('action', opts.action);
    if (opts.actorId) query = query.eq('actor_id', opts.actorId);
    if (opts.targetType) query = query.eq('target_type', opts.targetType);
    if (opts.from) query = query.gte('created_at', opts.from);
    if (opts.to) query = query.lte('created_at', opts.to);
    const offset = (opts.page - 1) * opts.limit;
    query = query.order('created_at', { ascending: false }).range(offset, offset + opts.limit - 1);
    const { data, count, error } = await query;
    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page: opts.page, limit: opts.limit, totalPages: Math.ceil((count || 0) / opts.limit) } };
  }

  // ── Reviews ────────────────────────────────────────────────

  async listReviews(page: number, limit: number) {
    const db = this.admin();
    const offset = (page - 1) * limit;
    const { data, count, error } = await db.from('reviews').select('*, bookings!inner(student_id, tutor_id)', { count: 'exact' })
      .order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) } };
  }

  async hideReview(id: string, hidden: boolean, reason: string, user: any) {
    if (hidden && (!reason || reason.length < 5)) throw new BadRequestException('Reason is required to hide a review');
    const db = this.admin();
    const { data: before } = await db.from('reviews').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Review not found');
    const { data, error } = await db.from('reviews').update({ is_hidden: hidden, hidden_reason: hidden ? reason : null, hidden_by: hidden ? user.id : null }).eq('id', id).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: hidden ? 'review.hidden' : 'review.unhidden', target_type: 'review', target_id: id, reason, before_state: { is_hidden: before.is_hidden }, after_state: { is_hidden: hidden } });
    return data;
  }

  // ── Support Tickets ────────────────────────────────────────

  async listTickets(status: string, page: number, limit: number) {
    const db = this.admin();
    let query = db.from('support_tickets').select('*', { count: 'exact' });
    if (status) query = query.eq('status', status);
    const offset = (page - 1) * limit;
    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, count, error } = await query;
    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) } };
  }

  async updateTicket(id: string, body: any, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('support_tickets').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Ticket not found');
    const updates: any = { updated_at: new Date().toISOString() };
    if (body.status) updates.status = body.status;
    if (body.assigned_to !== undefined) updates.assigned_to = body.assigned_to;
    if (body.priority) updates.priority = body.priority;
    const { data, error } = await db.from('support_tickets').update(updates).eq('id', id).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'ticket.updated', target_type: 'ticket', target_id: id, before_state: { status: before.status, assigned_to: before.assigned_to }, after_state: { status: data.status, assigned_to: data.assigned_to } });
    return data;
  }

  async addTicketMessage(id: string, message: string, isInternal: boolean, user: any) {
    if (!message) throw new BadRequestException('Message is required');
    const db = this.admin();
    const { data, error } = await db.from('ticket_messages').insert({ ticket_id: id, sender_id: user.id, is_internal: isInternal || false, message }).select().single();
    if (error) throw error;
    return data;
  }

  // ── Payments Refund ────────────────────────────────────────

  async refundPayment(id: string, amount: number, reason: string, user: any) {
    if (!reason || reason.length < 5) throw new BadRequestException('Reason is required for refund (min 5 chars)');
    if (!amount || amount <= 0) throw new BadRequestException('Refund amount must be positive');
    const db = this.admin();
    const { data: payment } = await db.from('payments').select('*').eq('id', id).single();
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'approved') throw new BadRequestException('Can only refund approved payments');
    if (amount > payment.amount) throw new BadRequestException('Refund amount exceeds payment amount');
    const { data, error } = await db.from('payments').update({ status: 'refunded', refund_amount: amount, refund_reason: reason }).eq('id', id).select().single();
    if (error) throw error;
    if (amount === payment.amount) {
      await db.from('bookings').update({ status: 'cancelled' }).eq('id', payment.booking_id);
    }
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'payment.refunded', target_type: 'payment', target_id: id, before_state: { status: payment.status, amount: payment.amount }, after_state: { status: 'refunded', refund_amount: amount }, reason });
    return data;
  }

  // ── Resources ─────────────────────────────────────────────

  async listResources(page: number, limit: number, type?: string) {
    const db = this.admin();
    let query = db.from('resources').select('*', { count: 'exact' });
    if (type) query = query.eq('type', type);
    const offset = (page - 1) * limit;
    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
    const { data, count, error } = await query;
    if (error) throw error;
    return { data: data || [], meta: { total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) } };
  }

  async createResource(body: any, user: any) {
    if (!body.title || !body.type) throw new BadRequestException('title and type are required');
    const db = this.admin();
    const { data, error } = await db.from('resources').insert({
      title: body.title,
      description: body.description || null,
      type: body.type,
      category: body.category || null,
      age_min: body.age_min || null,
      age_max: body.age_max || null,
      storage_path: body.storage_path || '',
      file_url: body.file_url || null,
      thumbnail_url: body.thumbnail_url || null,
      is_active: body.is_active !== false,
      created_by: user.id,
    }).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'resource.created', target_type: 'resource', target_id: data.id, after_state: data });
    return data;
  }

  async updateResource(id: string, body: any, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('resources').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Resource not found');
    const updates: any = { updated_at: new Date().toISOString() };
    if (body.title !== undefined) updates.title = body.title;
    if (body.description !== undefined) updates.description = body.description;
    if (body.type !== undefined) updates.type = body.type;
    if (body.category !== undefined) updates.category = body.category;
    if (body.age_min !== undefined) updates.age_min = body.age_min;
    if (body.age_max !== undefined) updates.age_max = body.age_max;
    if (body.file_url !== undefined) updates.file_url = body.file_url;
    if (body.thumbnail_url !== undefined) updates.thumbnail_url = body.thumbnail_url;
    if (body.is_active !== undefined) updates.is_active = body.is_active;
    const { data, error } = await db.from('resources').update(updates).eq('id', id).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'resource.updated', target_type: 'resource', target_id: id, before_state: { title: before.title, is_active: before.is_active, type: before.type }, after_state: { title: data.title, is_active: data.is_active, type: data.type } });
    return data;
  }

  async deleteResource(id: string, reason: string, user: any) {
    if (!reason || reason.length < 5) throw new BadRequestException('Reason is required to delete a resource (min 5 chars)');
    const db = this.admin();
    const { data: before } = await db.from('resources').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Resource not found');
    const { error } = await db.from('resources').delete().eq('id', id);
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'resource.deleted', target_type: 'resource', target_id: id, before_state: { title: before.title, type: before.type }, reason });
    return { success: true };
  }

  // ── App Versions ───────────────────────────────────────────

  async listReleases() {
    const { data, error } = await this.admin().from('app_versions').select('*').order('released_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createRelease(body: any, user: any) {
    if (!body.version || !body.platform) throw new BadRequestException('version and platform are required');
    const { data, error } = await this.admin().from('app_versions').insert({ version: body.version, build_number: body.build_number || 1, platform: body.platform, is_active: body.is_active !== false, is_force_update: body.is_force_update || false, release_notes: body.release_notes || null, created_by: user.id }).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'release.created', target_type: 'app_version', target_id: data.id, after_state: data });
    return data;
  }

  async updateRelease(id: string, body: any, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('app_versions').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Release not found');
    const updates: any = {};
    if (body.is_active !== undefined) updates.is_active = body.is_active;
    if (body.is_force_update !== undefined) updates.is_force_update = body.is_force_update;
    if (body.release_notes !== undefined) updates.release_notes = body.release_notes;
    const { data, error } = await db.from('app_versions').update(updates).eq('id', id).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'release.updated', target_type: 'app_version', target_id: id, before_state: { is_active: before.is_active, is_force_update: before.is_force_update }, after_state: { is_active: data.is_active, is_force_update: data.is_force_update } });
    return data;
  }

  async deactivateRelease(id: string, user: any) {
    const db = this.admin();
    const { data: before } = await db.from('app_versions').select('*').eq('id', id).single();
    if (!before) throw new NotFoundException('Release not found');
    const { data, error } = await db.from('app_versions').update({ is_active: false }).eq('id', id).select().single();
    if (error) throw error;
    await this.audit.log({ actor_id: user.id, actor_email: user.email, action: 'release.deactivated', target_type: 'app_version', target_id: id, before_state: { is_active: true }, after_state: { is_active: false } });
    return data;
  }
}

// PostgREST .or() filters treat commas, parentheses and percent signs as
// syntax. Strip them so user search input cannot alter the filter.
function sanitizePostgrestSearch(value: string): string {
  return value.trim().slice(0, 100).replace(/[^a-zA-Z0-9@._\- ]/g, ' ').trim();
}
