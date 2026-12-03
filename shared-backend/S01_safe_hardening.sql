-- S01_safe_hardening.sql  (shared Supabase backend = leader's v1.1 schema)
-- NON-BREAKING for the v1.1 Android/web client: derived from a multi-line scan of every
-- `.from('x').insert/update/upsert/delete` in repo-v1.1/src (the app never writes bookings,
-- credit_transactions, or inserts rooms/room_participants directly; it uses SECURITY DEFINER RPCs).
-- Idempotent. Apply to STAGING first, run the app smoke test, then production.
-- Verified on an approximated replay (see shared-backend/README.md); re-verify on a real `supabase db dump`.

-- 1. Blocker 2 (room self-join): no direct INSERT into rooms / room_participants.
--    Joining goes through ensure_live_room / join_live_session (both SECURITY DEFINER).
REVOKE INSERT, DELETE ON public.room_participants FROM anon, authenticated;
REVOKE INSERT, DELETE ON public.rooms FROM anon, authenticated;

-- 2. Legacy money/booking tables are RPC-only (book_sessions, purchase_package, claim_free_trial_credits...).
REVOKE INSERT, UPDATE, DELETE ON public.bookings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.credit_transactions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.packages FROM anon, authenticated;

-- 3. Blocker 1 (tutor PII to anon): anon never reads the base table.
--    Public pages use a directory view WITHOUT active_session_url (that column leaked live-room links).
REVOKE ALL ON public.tutors FROM anon;
CREATE OR REPLACE VIEW public.public_tutors_directory AS
  SELECT id, user_id, name, name_ar, bio, bio_ar, subjects, hourly_rate, rating, review_count,
         students_count, experience_years, languages, avatar_url, video_url, is_online, is_live,
         is_verified, category, created_at
  FROM public.approved_tutors_public;
REVOKE ALL ON public.public_tutors_directory FROM PUBLIC;
GRANT SELECT ON public.public_tutors_directory TO anon, authenticated;
REVOKE SELECT ON public.approved_tutors_public FROM anon;   -- keeps active_session_url for signed-in users only

-- 4. SECURITY DEFINER RPCs the client uses all require a signed-in user. anon must not execute them.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.prosecdef
      AND p.proname IN ('book_sessions','purchase_package','claim_free_trial_credits','spend_trial_credit_for_live_join',
                        'start_tutor_live_session','end_tutor_live_session','ensure_live_room','join_live_session',
                        'set_student_draw_permission','get_tutor_reviews','can_i_review_tutor','get_participant_profiles',
                        'credit_balance','get_available_slots','is_room_member','is_room_host','can_draw_on_whiteboard')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', r.sig);
  END LOOP;
  -- purchase_package is granted to service_role only (fulfilment happens in the Chargily webhook)
  FOR r IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'purchase_package'
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
  -- register_user_account (creates auth users from SQL) is not called by any client code: remove from clients.
  FOR r IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'register_user_account'
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END $$;

-- 5. Trigger functions are never client-callable.
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace
      AND p.prorettype = 'trigger'::regtype
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
  END LOOP;
END $$;
