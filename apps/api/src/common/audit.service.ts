import { Injectable } from '@nestjs/common';
import { getSupabaseAdmin } from '../config/supabase';
import { logger } from './logger';

export interface AuditEntry {
  actor_id: string;
  actor_email?: string;
  actor_ip?: string;
  action: string;
  target_type: string;
  target_id?: string;
  before_state?: Record<string, unknown>;
  after_state?: Record<string, unknown>;
  reason?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  async log(entry: AuditEntry): Promise<void> {
    try {
      const admin = getSupabaseAdmin();
      await admin.from('audit_log').insert({
        actor_id: entry.actor_id,
        actor_email: entry.actor_email || null,
        actor_ip: entry.actor_ip || null,
        action: entry.action,
        target_type: entry.target_type,
        target_id: entry.target_id || null,
        before_state: entry.before_state || null,
        after_state: entry.after_state || null,
        reason: entry.reason || null,
        metadata: entry.metadata || {},
      });
      logger.info(`audit: ${entry.action}`, {
        actorId: entry.actor_id,
        targetType: entry.target_type,
        targetId: entry.target_id,
      });
    } catch (err) {
      logger.error('Failed to write audit log', { error: String(err), action: entry.action });
    }
  }
}
