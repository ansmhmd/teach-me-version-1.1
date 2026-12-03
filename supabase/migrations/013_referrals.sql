-- 013_referrals.sql
-- Referral system: each user gets a unique invite code; referring users earn rewards.

-- Referral code per profile (unique, uppercase alphanumeric)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;

-- Referrals
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rewarded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (referred_user_id)
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id, created_at DESC);

ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- RLS: users can read referrals they created (referrer)
CREATE POLICY "referrals_select_own" ON referrals
  FOR SELECT TO authenticated
  USING (referrer_id = auth.uid());

-- RLS: users can insert their own referral (referrer)
CREATE POLICY "referrals_insert_own" ON referrals
  FOR INSERT TO authenticated
  WITH CHECK (referrer_id = auth.uid());

-- Backfill referral codes for existing profiles
DO $$
DECLARE
  r RECORD;
  code TEXT;
BEGIN
  FOR r IN SELECT user_id FROM profiles WHERE referral_code IS NULL LOOP
    code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    UPDATE profiles SET referral_code = code WHERE user_id = r.user_id;
  END LOOP;
END $$;
