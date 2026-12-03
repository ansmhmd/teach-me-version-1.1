-- Migration 008: Password reset tokens table
-- Created: 2026-07-22
-- Purpose: Support password reset flow with single-use, time-limited tokens

CREATE TABLE IF NOT EXISTS password_resets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX idx_password_resets_user_id ON password_resets(user_id);
CREATE INDEX idx_password_resets_expires_at ON password_resets(expires_at);

ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role only access" ON password_resets
  FOR ALL
  USING (auth.role() = 'service_role');

-- Cleanup: delete expired tokens older than 24 hours
CREATE OR REPLACE FUNCTION cleanup_expired_password_resets()
RETURNS void AS $$
BEGIN
  DELETE FROM password_resets
  WHERE expires_at < now() - interval '24 hours';
END;
$$ LANGUAGE plpgsql;

-- Run cleanup periodically (schedule via pg_cron or application-level cron)
-- SELECT cleanup_expired_password_resets();
