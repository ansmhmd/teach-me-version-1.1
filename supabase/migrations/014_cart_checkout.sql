-- 014_cart_checkout.sql
-- Multi-item shopping cart: one cart per user, one row per course.
-- Checkout materializes the cart into existing bookings + payments (1 payment per booking).

-- ----- carts (1:1 with auth.users) -----
CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----- cart_items (one course per row, price snapshot) -----
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  tutor_id UUID NOT NULL REFERENCES tutors(id) ON DELETE CASCADE,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  quantity SMALLINT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  booking_date DATE,
  start_time TIME,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cart_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_course ON cart_items(course_id);

-- Auto-update carts.updated_at
CREATE TRIGGER trg_carts_updated_at BEFORE UPDATE ON carts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- ----- carts RLS: own only -----
CREATE POLICY "carts_select_own" ON carts
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "carts_insert_own" ON carts
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "carts_update_own" ON carts
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "carts_delete_own" ON carts
  FOR DELETE USING (auth.uid() = user_id);

-- ----- cart_items RLS: via owning cart -----
CREATE POLICY "cart_items_select_own" ON cart_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM carts WHERE id = cart_id AND user_id = auth.uid())
  );
CREATE POLICY "cart_items_insert_own" ON cart_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM carts WHERE id = cart_id AND user_id = auth.uid())
  );
CREATE POLICY "cart_items_update_own" ON cart_items
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM carts WHERE id = cart_id AND user_id = auth.uid())
  );
CREATE POLICY "cart_items_delete_own" ON cart_items
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM carts WHERE id = cart_id AND user_id = auth.uid())
  );