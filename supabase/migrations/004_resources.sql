-- Resource Library for admin-managed learning content
-- Replaces direct parent file upload with an admin-curated library

CREATE TYPE resource_type AS ENUM ('book', 'pdf', 'audio', 'video', 'document', 'other');

CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  type resource_type NOT NULL DEFAULT 'other',
  category TEXT,
  age_min INTEGER,
  age_max INTEGER,
  storage_path TEXT NOT NULL,
  file_url TEXT,
  thumbnail_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type);
CREATE INDEX IF NOT EXISTS idx_resources_active ON resources(is_active);
CREATE INDEX IF NOT EXISTS idx_resources_created_by ON resources(created_by);

-- Add resource_id to bookings (renamed from sessions per existing schema)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS resource_id UUID REFERENCES resources(id) ON DELETE SET NULL;

-- RLS policies
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active resources" ON resources
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins read all resources" ON resources
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admins insert resources" ON resources
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admins update resources" ON resources
  FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admins delete resources" ON resources
  FOR DELETE USING (auth.jwt() ->> 'role' = 'admin');
