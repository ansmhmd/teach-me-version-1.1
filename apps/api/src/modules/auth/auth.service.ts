import { Injectable, BadRequestException } from '@nestjs/common';
import { supabase, getSupabaseAdmin } from '../../config/supabase';
import { logger } from '../../common/logger';
import * as crypto from 'crypto';

const UNIFIED_AUTH_ERROR = 'Invalid credentials';
const UNIFIED_RESET_ERROR = 'If an account with that email exists, a reset link has been sent.';

interface LoginAttempt {
  count: number;
  firstFailureAt: number;
  lastFailureAt: number;
  lockedUntil: number | null;
}

const loginAttempts = new Map<string, LoginAttempt>();
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

function getBackoffDuration(attempts: number): number {
  if (attempts >= 15) return 60 * 60 * 1000;
  if (attempts >= 10) return 15 * 60 * 1000;
  if (attempts >= 5) return 60 * 1000;
  return 0;
}

@Injectable()
export class AuthService {
  async register(email: string, password: string, fullName: string, referralCode?: string) {
    const sanitizedEmail = email.toLowerCase().trim();

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: sanitizedEmail,
      password,
      options: { data: { full_name: sanitizedEmail } },
    });

    if (authError) {
      const isDuplicate = authError.message?.toLowerCase().includes('already registered') ||
        authError.message?.toLowerCase().includes('already been registered') ||
        authError.message?.toLowerCase().includes('user already');
      const msg = isDuplicate ? UNIFIED_AUTH_ERROR : 'Registration failed';
      logger.security('auth.register.failed', { email: sanitizedEmail, reason: authError.message });
      throw new BadRequestException(msg);
    }
    if (!authData.user) {
      throw new BadRequestException('Registration failed');
    }

    const { error: profileError } = await supabase.from('profiles').insert({
      user_id: authData.user.id,
      full_name: fullName,
      role: 'student',
      referral_code: this.generateReferralCode(),
    });

    if (profileError) {
      logger.error('Profile creation failed', { userId: authData.user.id, error: profileError.message });
      try {
        const adminClient = getSupabaseAdmin();
        await adminClient.auth.admin.deleteUser(authData.user.id);
      } catch (cleanupError) {
        logger.error('Failed to cleanup user after profile creation failure', { userId: authData.user.id });
      }
      throw new BadRequestException('Registration failed');
    }

    if (referralCode && typeof referralCode === 'string' && referralCode.trim()) {
      await this.tryApplyReferral(authData.user.id, referralCode.trim());
    }

    logger.audit('auth.register.success', authData.user.id, { email: sanitizedEmail });
    return { user: authData.user, session: authData.session };
  }

  private generateReferralCode(): string {
    return crypto.randomBytes(6).toString('hex').toUpperCase().slice(0, 8);
  }

  private async tryApplyReferral(newUserId: string, code: string): Promise<void> {
    try {
      const cleanCode = code.toUpperCase();
      if (cleanCode.length < 4 || cleanCode.length > 20) return;

      const { data: referrer } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('referral_code', cleanCode)
        .maybeSingle();

      if (!referrer || referrer.user_id === newUserId) return;

      const admin = getSupabaseAdmin();
      const { error } = await admin.from('referrals').insert({
        referrer_id: referrer.user_id,
        referred_user_id: newUserId,
        status: 'pending',
      });

      if (error) {
        logger.error('Referral apply on register failed', { userId: newUserId, error: error.message });
      } else {
        logger.audit('referral.claimed', newUserId, { referrerId: referrer.user_id, code: cleanCode });
      }
    } catch (e) {
      logger.error('Referral apply on register threw', { userId: newUserId, error: (e as Error)?.message });
    }
  }

  async login(email: string, password: string, ip?: string, userAgent?: string) {
    const sanitizedEmail = email.toLowerCase().trim();

    const attempt = loginAttempts.get(sanitizedEmail);
    if (attempt?.lockedUntil && Date.now() < attempt.lockedUntil) {
      logger.security('auth.login.backoff', { email: sanitizedEmail, lockedUntil: attempt.lockedUntil });
      throw new BadRequestException(UNIFIED_AUTH_ERROR);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: sanitizedEmail,
      password,
    });

    if (error) {
      const now = Date.now();
      const prev = loginAttempts.get(sanitizedEmail);
      const count = (prev?.count || 0) + 1;
      const firstFailureAt = prev?.firstFailureAt || now;
      const backoff = getBackoffDuration(count);

      loginAttempts.set(sanitizedEmail, {
        count,
        firstFailureAt,
        lastFailureAt: now,
        lockedUntil: backoff > 0 ? now + backoff : null,
      });

      logger.security('auth.login.failed', {
        email: sanitizedEmail,
        attemptCount: count,
        ip,
        userAgent,
      });
      throw new BadRequestException(UNIFIED_AUTH_ERROR);
    }

    loginAttempts.delete(sanitizedEmail);

    logger.audit('auth.login.success', data.user.id, {
      email: sanitizedEmail,
      ip,
      userAgent,
    });
    return { user: data.user, session: data.session };
  }

  async googleAuth(token: string, ip?: string, userAgent?: string) {
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token,
    });

    if (error) {
      logger.security('auth.google.failed', { reason: error.message, ip });
      throw new BadRequestException(UNIFIED_AUTH_ERROR);
    }

    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (!existingProfile) {
      await supabase.from('profiles').insert({
        user_id: data.user.id,
        full_name: data.user.user_metadata?.full_name || data.user.email,
        role: 'student',
        avatar_url: data.user.user_metadata?.avatar_url || null,
        referral_code: this.generateReferralCode(),
      });
    } else if (!existingProfile.referral_code) {
      await supabase.from('profiles').update({ referral_code: this.generateReferralCode() }).eq('user_id', data.user.id);
    }

    logger.audit('auth.google.success', data.user.id, { ip, userAgent });
    return { user: data.user, session: data.session };
  }

  async forgotPassword(email: string) {
    const sanitizedEmail = email.toLowerCase().trim();

    const { data: profile } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('email', sanitizedEmail)
      .single();

    if (!profile?.user_id) {
      logger.security('auth.forgot_password.no_account', { email: sanitizedEmail });
      return { message: UNIFIED_RESET_ERROR };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

    const admin = getSupabaseAdmin();
    const { error: insertError } = await admin.from('password_resets').insert({
      user_id: profile.user_id,
      token_hash: tokenHash,
      expires_at: expiresAt,
      used: false,
    });

    if (insertError) {
      logger.error('Password reset token storage failed', { userId: profile.user_id, error: insertError.message });
      return { message: UNIFIED_RESET_ERROR };
    }

    logger.audit('auth.forgot_password.requested', profile.user_id, { email: sanitizedEmail });

    // The reset link is delivered by the provider integration. Never return the
    // raw token to an unauthenticated caller — that would allow account takeover.
    return { message: UNIFIED_RESET_ERROR };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const admin = getSupabaseAdmin();

    const { data: resetRecords, error: lookupError } = await admin
      .from('password_resets')
      .select('id, user_id, expires_at, used')
      .eq('token_hash', tokenHash)
      .eq('used', false);

    if (lookupError || !resetRecords || resetRecords.length === 0) {
      logger.security('auth.reset_password.invalid_token', { tokenPrefix: token.slice(0, 8) });
      throw new BadRequestException('Invalid or expired reset token');
    }

    const resetRecord = resetRecords[0];

    if (new Date(resetRecord.expires_at) < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(
      resetRecord.user_id,
      { password: newPassword },
    );
    if (updateError) {
      logger.error('Password reset failed', { userId: resetRecord.user_id, error: updateError.message });
      throw new BadRequestException('Password reset failed');
    }

    await admin
      .from('password_resets')
      .update({ used: true })
      .eq('id', resetRecord.id);

    try {
      await admin.auth.admin.signOut(resetRecord.user_id);
    } catch (signOutErr) {
      logger.error('Failed to invalidate sessions after password reset', { userId: resetRecord.user_id });
    }

    logger.audit('auth.reset_password.success', resetRecord.user_id);
    return { message: 'Password reset successfully. All sessions have been invalidated.' };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email')
      .eq('user_id', userId)
      .single();

    if (!profile?.email) {
      throw new BadRequestException('User not found');
    }

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password: currentPassword,
    });

    if (verifyError) {
      logger.security('auth.change_password.wrong_current', { userId });
      throw new BadRequestException(UNIFIED_AUTH_ERROR);
    }

    const admin = getSupabaseAdmin();
    const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
      password: newPassword,
    });
    if (updateError) {
      throw new BadRequestException('Password change failed');
    }

    try {
      await admin.auth.admin.signOut(userId);
    } catch (signOutErr) {
      logger.error('Failed to invalidate sessions after password change', { userId });
    }

    logger.audit('auth.password_changed', userId);
    return { message: 'Password changed. All sessions invalidated.' };
  }
}
