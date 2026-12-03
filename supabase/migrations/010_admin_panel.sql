-- Migration 010: Admin panel infrastructure
-- Purpose: Role hierarchy, audit log, feature flags, support tickets, reviews moderation

-- ============================================================
-- 1. ADMIN PERMISSIONS (Role Hierarchy)
-- ============================================================
-- NULL = Super Admin (T0) — all permissions
-- Non-NULL = restricted admin with specific permissions array

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS admin_permissions JSONB DEFAULT NULL;

COMMENT ON COLUMN profiles.admin_permissions IS 'NULL = Super Admin. Non-NULL = { tier: string, permissions: string[] }';


-- ============================================================
-- 2. AUDIT LOG (Immutable compliance record)
-- ============================================================

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_email TEXT,
  actor_ip INET,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  before_state JSONB,
  after_state JSONB,
  reason TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_actor ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_log_target ON audit_log(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC);

-- RLS: admins can read, only service_role can write
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_log_admin_read" ON audit_log
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');


-- ============================================================
-- 3. FEATURE FLAGS
-- ============================================================

CREATE TABLE IF NOT EXISTS feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  description TEXT,
  is_enabled BOOLEAN DEFAULT false,
  rollout_percentage INT DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  target_roles TEXT[] DEFAULT '{}',
  config JSONB DEFAULT '{}',
  created_by TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feature_flags_admin_all" ON feature_flags
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "feature_flags_auth_read" ON feature_flags
  FOR SELECT USING (auth.role() = 'authenticated');


-- ============================================================
-- 4. SUPPORT TICKETS
-- ============================================================

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  source TEXT NOT NULL CHECK (source IN ('in_app', 'email', 'store_review')),
  category TEXT NOT NULL CHECK (category IN ('bug', 'billing', 'feature_request', 'account', 'other')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved', 'closed')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to TEXT,
  related_code_section TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id TEXT,
  is_internal BOOLEAN DEFAULT false,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned ON support_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages(ticket_id);

-- RLS
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tickets_admin_all" ON support_tickets
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "ticket_messages_admin_all" ON ticket_messages
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "tickets_user_own" ON support_tickets
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tickets_user_insert" ON support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);


-- ============================================================
-- 5. REVIEWS MODERATION
-- ============================================================

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN DEFAULT false;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS hidden_reason TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS hidden_by TEXT;


-- ============================================================
-- 6. APP VERSIONS (Release Management)
-- ============================================================

CREATE TABLE IF NOT EXISTS app_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  build_number INT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  is_active BOOLEAN DEFAULT true,
  is_force_update BOOLEAN DEFAULT false,
  release_notes TEXT,
  released_at TIMESTAMPTZ DEFAULT now(),
  created_by TEXT
);

-- RLS
ALTER TABLE app_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app_versions_admin_all" ON app_versions
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');
CREATE POLICY "app_versions_auth_read" ON app_versions
  FOR SELECT USING (auth.role() = 'authenticated');
