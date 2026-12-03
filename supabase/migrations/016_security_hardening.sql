-- 016_security_hardening.sql
-- Closes privilege-escalation, free-booking, price-tampering and admin-RLS defects
-- found by running migrations 001-015 on a real PostgreSQL 16 instance with
-- attack scenarios (see docs/UPGRADE_PLAN.md section 3).
-- Re-runnable: every statement is idempotent.
--
-- This file is SAFE to apply before the API refactor (nothing here removes a privilege the
-- current API may still rely on). The privilege lock-down is in 017_lock_data_api_writes.sql,
-- which MUST be applied only after the API uses the service-role client for all data access (task T03).

-- ============================================================================
-- 1. Admin check that actually works
--    `auth.jwt() ->> 'role'` is the Postgres role claim ('authenticated'), never 'admin',
--    so all 28 admin policies were dead. Replace with a live lookup in a private schema.
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = (SELECT auth.uid())
      AND p.role = 'admin'::public.user_role
  );
$$;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO anon, authenticated, service_role;

DO $$
DECLARE
  p RECORD;
  old_expr CONSTANT text := '((auth.jwt() ->> ''role''::text) = ''admin''::text)';
  new_expr CONSTANT text := '(SELECT private.is_admin())';
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (coalesce(qual, '') LIKE '%' || old_expr || '%' OR coalesce(with_check, '') LIKE '%' || old_expr || '%')
  LOOP
    IF p.qual IS NOT NULL AND p.qual LIKE '%' || old_expr || '%' THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I USING (%s)',
        p.policyname, p.schemaname, p.tablename, replace(p.qual, old_expr, new_expr));
    END IF;
    IF p.with_check IS NOT NULL AND p.with_check LIKE '%' || old_expr || '%' THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I WITH CHECK (%s)',
        p.policyname, p.schemaname, p.tablename, replace(p.with_check, old_expr, new_expr));
    END IF;
  END LOOP;
END $$;

-- Explicit super-admin instead of the NULL convention the API guard rejects.
UPDATE public.profiles
SET admin_permissions = '{"tier":"super","permissions":["*"]}'::jsonb
WHERE role = 'admin'::public.user_role AND admin_permissions IS NULL;

-- A tutor must be able to read their own (not yet verified) row.
DROP POLICY IF EXISTS "tutors_select_own" ON public.tutors;
CREATE POLICY "tutors_select_own" ON public.tutors
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Review policy compared a column with itself, so after the first review nobody could review.
DROP POLICY IF EXISTS "reviews_insert_student" ON public.reviews;
CREATE POLICY "reviews_insert_student" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = student_id
    AND EXISTS (SELECT 1 FROM public.bookings b
                WHERE b.id = reviews.booking_id AND b.student_id = (SELECT auth.uid()) AND b.status = 'completed')
    AND NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.booking_id = reviews.booking_id)
  );

-- ============================================================================
-- 4. Integrity constraints (NOT VALID first so existing rows cannot block the deploy)
-- ============================================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'courses_seats_nonneg') THEN
    ALTER TABLE public.courses ADD CONSTRAINT courses_seats_nonneg CHECK (seats_left IS NULL OR seats_left >= 0) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_amount_positive') THEN
    ALTER TABLE public.payments ADD CONSTRAINT payments_amount_positive CHECK (amount > 0) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_price_nonneg') THEN
    ALTER TABLE public.bookings ADD CONSTRAINT bookings_price_nonneg CHECK (total_price >= 0) NOT VALID;
  END IF;
END $$;

-- ============================================================================
-- 5. Payment events: idempotent provider webhooks + atomic confirmation
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payment_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider    TEXT NOT NULL,
  event_id    TEXT NOT NULL,
  event_type  TEXT NOT NULL,
  payment_id  UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  outcome     TEXT NOT NULL DEFAULT 'received',
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_events FROM anon, authenticated;
CREATE INDEX IF NOT EXISTS idx_payment_events_payment ON public.payment_events(payment_id);

-- confirm_payment: the ONLY way a payment becomes approved and a booking confirmed.
-- Called by the API after verifying a provider signature (Chargily) or an admin review (manual CCP).
CREATE OR REPLACE FUNCTION public.confirm_payment(
  p_payment_id UUID,
  p_provider   TEXT,
  p_event_id   TEXT,
  p_event_type TEXT,
  p_amount     NUMERIC,
  p_payload    JSONB DEFAULT '{}'::jsonb
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inserted INT;
  v_pay public.payments%ROWTYPE;
BEGIN
  INSERT INTO payment_events (provider, event_id, event_type, payment_id, payload)
  VALUES (p_provider, p_event_id, p_event_type, NULL,
          p_payload || jsonb_build_object('requested_payment_id', p_payment_id))   -- FK set only once the payment is known to exist
  ON CONFLICT (provider, event_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RETURN jsonb_build_object('status', 'duplicate');
  END IF;

  SELECT * INTO v_pay FROM payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    UPDATE payment_events SET outcome = 'unknown_payment' WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'unknown_payment');
  END IF;

  UPDATE payment_events SET payment_id = v_pay.id WHERE provider = p_provider AND event_id = p_event_id;

  IF v_pay.status = 'approved'::payment_status THEN
    UPDATE payment_events SET outcome = 'already_approved' WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'already_approved');
  END IF;

  IF p_amount IS DISTINCT FROM v_pay.amount THEN
    UPDATE payment_events SET outcome = 'amount_mismatch' WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'amount_mismatch', 'expected', v_pay.amount, 'received', p_amount);
  END IF;

  UPDATE payments SET status = 'approved'::payment_status WHERE id = v_pay.id;
  UPDATE bookings SET status = 'confirmed'::booking_status
  WHERE id = v_pay.booking_id AND status = 'pending'::booking_status;
  UPDATE payment_events SET outcome = 'confirmed' WHERE provider = p_provider AND event_id = p_event_id;
  RETURN jsonb_build_object('status', 'confirmed', 'booking_id', v_pay.booking_id);
END;
$$;
REVOKE ALL ON FUNCTION public.confirm_payment(UUID, TEXT, TEXT, TEXT, NUMERIC, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_payment(UUID, TEXT, TEXT, TEXT, NUMERIC, JSONB) TO service_role;

-- ============================================================================
-- 6. checkout_cart v2: fixes 015 (enum cast made every call fail), trusts only courses.price,
--    locks in a stable order (no deadlocks between carts), rejects unpublished courses.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.checkout_cart(
  p_user_id UUID,
  p_payment_method TEXT,
  p_transaction_id TEXT,
  p_receipt_url TEXT,
  p_request_key TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing JSONB;
  v_cart_id UUID;
  v_item RECORD;
  v_price NUMERIC;
  v_booking_id UUID;
  v_payment_id UUID;
  v_total NUMERIC := 0;
  v_bookings JSONB := '[]'::jsonb;
  v_payments JSONB := '[]'::jsonb;
  v_response JSONB;
BEGIN
  SELECT response INTO v_existing FROM checkout_requests
  WHERE request_key = p_request_key AND user_id = p_user_id;
  IF FOUND THEN RETURN v_existing; END IF;

  SELECT id INTO v_cart_id FROM carts WHERE user_id = p_user_id FOR UPDATE;

  -- A concurrent retry waited on the cart lock; re-check for the stored response.
  SELECT response INTO v_existing FROM checkout_requests
  WHERE request_key = p_request_key AND user_id = p_user_id;
  IF FOUND THEN RETURN v_existing; END IF;

  IF v_cart_id IS NULL OR NOT EXISTS (SELECT 1 FROM cart_items WHERE cart_id = v_cart_id) THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN
    SELECT ci.id, ci.course_id, ci.tutor_id, ci.booking_date, ci.start_time,
           ci.unit_price, ci.quantity
    FROM cart_items ci
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.course_id            -- stable lock order across all carts
    FOR UPDATE OF ci
  LOOP
    DECLARE
      c RECORD;
    BEGIN
      SELECT id, tutor_id, price, is_published, seats_left, date, time, duration
        INTO c FROM courses WHERE id = v_item.course_id FOR UPDATE;

      IF NOT FOUND OR NOT c.is_published THEN
        RAISE EXCEPTION 'Course is not available' USING ERRCODE = '22023';
      END IF;
      IF c.price IS DISTINCT FROM v_item.unit_price THEN
        RAISE EXCEPTION 'Price changed' USING ERRCODE = '40001';
      END IF;
      IF c.seats_left IS NOT NULL AND c.seats_left < v_item.quantity THEN
        RAISE EXCEPTION 'No seats left for this course' USING ERRCODE = '23514';
      END IF;
      IF c.seats_left IS NOT NULL THEN
        UPDATE courses SET seats_left = seats_left - v_item.quantity WHERE id = c.id;
      END IF;
      v_price := c.price * v_item.quantity;

      INSERT INTO bookings (student_id, tutor_id, course_id, date, start_time, duration_minutes, total_price, status)
      VALUES (
        p_user_id, c.tutor_id, c.id,
        COALESCE(v_item.booking_date, c.date),
        COALESCE(v_item.start_time, c.time, '09:00'::time),
        CASE
          WHEN c.duration ~* '([0-9]+(\.[0-9]+)?)\s*(h|hr|hrs|hour|hours)' THEN
            ROUND((substring(c.duration FROM '([0-9]+(?:\.[0-9]+)?)\s*(?:h|hr|hrs|hour|hours)'))::numeric * 60)::int
          WHEN c.duration ~* '([0-9]+)\s*(m|min|mins|minute|minutes)' THEN
            substring(c.duration FROM '([0-9]+)\s*(?:m|min|mins|minute|minutes)')::int
          ELSE 60
        END,
        v_price, 'pending'::booking_status
      ) RETURNING id INTO v_booking_id;

      INSERT INTO payments (booking_id, student_id, amount, method, transaction_id, receipt_url, status)
      VALUES (v_booking_id, p_user_id, v_price, p_payment_method::payment_method,
              p_transaction_id, p_receipt_url, 'pending'::payment_status)
      RETURNING id INTO v_payment_id;
    END;

    v_total := v_total + v_price;
    v_bookings := v_bookings || jsonb_build_array(v_booking_id);
    v_payments := v_payments || jsonb_build_array(v_payment_id);
  END LOOP;

  DELETE FROM cart_items WHERE cart_id = v_cart_id;

  v_response := jsonb_build_object('bookings', v_bookings, 'payments', v_payments, 'total', v_total);
  INSERT INTO checkout_requests (request_key, user_id, response)
  VALUES (p_request_key, p_user_id, v_response)
  ON CONFLICT (request_key) DO NOTHING;
  RETURN v_response;
END;
$$;
REVOKE ALL ON FUNCTION public.checkout_cart(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.checkout_cart(UUID, TEXT, TEXT, TEXT, TEXT) TO service_role;
