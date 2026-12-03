-- 017_lock_data_api_writes.sql
-- DECISION (ADR 005): the Data API (PostgREST) is READ-ONLY for end users on money, booking,
-- pricing, role and verification data. All writes go through the NestJS API (service role) or
-- SECURITY DEFINER RPCs that only service_role can execute.
--
-- !! APPLY ONLY AFTER task T03 is deployed (API uses getSupabaseAdmin() for every data query
-- !! and a throw-away anon client for sign-in calls). Before that, the shared anon client
-- !! writes to these tables and this migration would break v1 registration, cart and logging.
-- Tested on PostgreSQL 16 with attack scenarios: docs/UPGRADE_PLAN.md section 3.

-- ============================================================================
-- 1. Users can no longer edit privileged columns (role, is_verified, rating, price, status)
-- ============================================================================
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, avatar_url, phone, bio, language) ON public.profiles TO authenticated;

REVOKE INSERT, UPDATE ON public.tutors FROM anon, authenticated;
GRANT UPDATE (name, name_ar, bio, bio_ar, subjects, hourly_rate, languages, avatar_url,
              video_url, is_online, response_time, experience_years, category)
  ON public.tutors TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.bookings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payments FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.reviews  FROM anon, authenticated;
REVOKE INSERT, UPDATE ON public.cart_items FROM anon, authenticated;   -- unit_price was owner-writable

REVOKE UPDATE ON public.notifications FROM anon, authenticated;
GRANT UPDATE (read) ON public.notifications TO authenticated;

REVOKE UPDATE ON public.user_settings FROM anon, authenticated;
GRANT UPDATE (language, notifications_enabled, dark_mode) ON public.user_settings TO authenticated;

-- ============================================================================
-- 2. Operational logs are server-only (were readable and writable by anon)
-- ============================================================================
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.logs FROM anon, authenticated;

