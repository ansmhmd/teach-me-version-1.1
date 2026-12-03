-- 015_checkout_atomicity_refunds.sql
-- Additive reliability migration. Existing clients keep working unchanged.

-- Refund bookkeeping used by the admin refund endpoint.
ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'refunded';
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refund_amount NUMERIC;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS refund_reason TEXT;

-- One checkout attempt per idempotency key. The stored response is replayed
-- when a client retries after a timeout or a dropped connection.
CREATE TABLE IF NOT EXISTS checkout_requests (
  request_key TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  response JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE checkout_requests ENABLE ROW LEVEL SECURITY;

-- Only the API service role executes the checkout transaction.
CREATE OR REPLACE FUNCTION checkout_cart(
  p_user_id UUID,
  p_payment_method TEXT,
  p_transaction_id TEXT,
  p_receipt_url TEXT,
  p_request_key TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing JSONB;
  v_cart_id UUID;
  v_cart_exists BOOLEAN;
  v_item RECORD;
  v_booking_id UUID;
  v_payment_id UUID;
  v_total NUMERIC := 0;
  v_bookings JSONB := '[]'::jsonb;
  v_payments JSONB := '[]'::jsonb;
  v_response JSONB;
BEGIN
  SELECT response INTO v_existing
  FROM checkout_requests
  WHERE request_key = p_request_key AND user_id = p_user_id;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  SELECT id INTO v_cart_id FROM carts WHERE user_id = p_user_id FOR UPDATE;
  v_cart_exists := FOUND;

  -- A concurrent retry can wait on the cart row until the first attempt commits.
  SELECT response INTO v_existing
  FROM checkout_requests
  WHERE request_key = p_request_key AND user_id = p_user_id;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  IF NOT v_cart_exists OR NOT EXISTS (SELECT 1 FROM cart_items WHERE cart_id = v_cart_id) THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN
    SELECT ci.id, ci.course_id, ci.tutor_id, ci.booking_date, ci.start_time,
           ci.unit_price, ci.quantity, c.date, c.time, c.duration
    FROM cart_items ci
    LEFT JOIN courses c ON c.id = ci.course_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.created_at, ci.id
    FOR UPDATE OF ci
  LOOP
    IF v_item.course_id IS NOT NULL THEN
      UPDATE courses
      SET seats_left = seats_left - v_item.quantity
      WHERE id = v_item.course_id
        AND (seats_left IS NULL OR seats_left >= v_item.quantity);

      IF NOT FOUND THEN
        RAISE EXCEPTION 'No seats left for this course' USING ERRCODE = '23514';
      END IF;
    END IF;

    INSERT INTO bookings (
      student_id, tutor_id, course_id, date, start_time, duration_minutes, total_price, status
    ) VALUES (
      p_user_id,
      v_item.tutor_id,
      v_item.course_id,
      COALESCE(v_item.booking_date, v_item.date),
      COALESCE(v_item.start_time, v_item.time, '09:00'::time),
      CASE
        WHEN v_item.duration ~* '([0-9]+(?:\.[0-9]+)?)\s*(h|hr|hrs|hour|hours)' THEN
          ROUND((substring(v_item.duration FROM '([0-9]+(?:\.[0-9]+)?)\s*(?:h|hr|hrs|hour|hours)'))::numeric * 60)::int
        WHEN v_item.duration ~* '([0-9]+)\s*(m|min|mins|minute|minutes)' THEN
          substring(v_item.duration FROM '([0-9]+)\s*(?:m|min|mins|minute|minutes)')::int
        ELSE 60
      END,
      v_item.unit_price * v_item.quantity,
      'pending'
    )
    RETURNING id INTO v_booking_id;

    INSERT INTO payments (
      booking_id, student_id, amount, method, transaction_id, receipt_url, status
    ) VALUES (
      v_booking_id, p_user_id, v_item.unit_price * v_item.quantity,
      p_payment_method, p_transaction_id, p_receipt_url, 'pending'
    )
    RETURNING id INTO v_payment_id;

    v_total := v_total + v_item.unit_price * v_item.quantity;
    v_bookings := v_bookings || jsonb_build_array(v_booking_id);
    v_payments := v_payments || jsonb_build_array(v_payment_id);
  END LOOP;

  DELETE FROM cart_items WHERE cart_id = v_cart_id;

  v_response := jsonb_build_object(
    'bookings', v_bookings,
    'payments', v_payments,
    'total', v_total
  );

  INSERT INTO checkout_requests (request_key, user_id, response)
  VALUES (p_request_key, p_user_id, v_response)
  ON CONFLICT (request_key) DO NOTHING;

  RETURN v_response;
END;
$$;

REVOKE ALL ON FUNCTION checkout_cart(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION checkout_cart(UUID, TEXT, TEXT, TEXT, TEXT) TO service_role;
