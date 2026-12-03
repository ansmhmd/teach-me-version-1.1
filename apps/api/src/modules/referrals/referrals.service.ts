import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { supabase, getSupabaseAdmin } from '../../config/supabase';
import { logger } from '../../common/logger';
import { randomBytes } from 'crypto';

@Injectable()
export class ReferralsService {
  async myReferrals(userId: string) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('referral_code')
      .eq('user_id', userId)
      .single();

    if (!profile) throw new NotFoundException('Profile not found');

    let code = profile.referral_code;
    if (!code) {
      code = this.generateCode();
      await supabase.from('profiles').update({ referral_code: code }).eq('user_id', userId);
    }

    const { data: referrals } = await supabase
      .from('referrals')
      .select('id, status, created_at, referred_user_id')
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false });

    const referredIds = (referrals || []).map(r => r.referred_user_id);
    const referredProfiles: Record<string, any> = {};
    if (referredIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .in('user_id', referredIds);
      (profiles || []).forEach(p => { referredProfiles[p.user_id] = p; });
    }

    const list = (referrals || []).map(r => ({
      id: r.id,
      status: r.status,
      created_at: r.created_at,
      referred_user_id: r.referred_user_id,
      referred_full_name: referredProfiles[r.referred_user_id]?.full_name || 'Invited user',
      referred_avatar_url: referredProfiles[r.referred_user_id]?.avatar_url || null,
    }));

    return {
      code,
      totalReferrals: list.length,
      rewarded: list.filter(r => r.status === 'rewarded').length,
      pending: list.filter(r => r.status === 'pending').length,
      data: list,
    };
  }

  async claim(code: string, userId: string) {
    if (!code || typeof code !== 'string') {
      throw new BadRequestException('A referral code is required');
    }

    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 4 || cleanCode.length > 20) {
      throw new BadRequestException('Invalid referral code');
    }

    const { data: referrer } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('referral_code', cleanCode)
      .maybeSingle();

    if (!referrer) {
      throw new BadRequestException('Invalid referral code');
    }

    if (referrer.user_id === userId) {
      throw new BadRequestException('You cannot refer yourself');
    }

    const { data: existing } = await supabase
      .from('referrals')
      .select('id')
      .eq('referred_user_id', userId)
      .maybeSingle();

    if (existing) {
      throw new BadRequestException('You have already used a referral code');
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.from('referrals').insert({
      referrer_id: referrer.user_id,
      referred_user_id: userId,
      status: 'pending',
    }).select().single();

    if (error) {
      logger.error('Referral claim failed', { userId, code: cleanCode, error: error.message });
      throw new BadRequestException('Unable to apply referral code');
    }

    logger.audit('referral.claimed', userId, { referrerId: referrer.user_id, code: cleanCode });
    return { message: 'Referral code applied', referral: data };
  }

  private generateCode(): string {
    return randomBytes(6).toString('hex').toUpperCase().slice(0, 8);
  }
}