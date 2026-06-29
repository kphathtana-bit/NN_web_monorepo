-- ============================================================
-- BẮT BUỘC: Chạy TOÀN BỘ file này trong Supabase Dashboard
-- Project: ridabwmqotgmvsuacdeq → SQL Editor → New query → Run
-- Sửa lỗi "ບໍ່ສາມາດສ້າງຄຳສັ່ງຊື້" (HTTP 400/401 trên /rest/v1/orders)
-- ============================================================

GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;

DROP POLICY IF EXISTS "anyone create order" ON public.orders;
DROP POLICY IF EXISTS "create order with valid info" ON public.orders;

CREATE POLICY "create order with valid info" ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    length(customer_name) BETWEEN 1 AND 200
    AND length(customer_phone) BETWEEN 3 AND 30
    AND length(customer_address) BETWEEN 1 AND 500
    AND total >= 0
    AND (user_id IS NULL OR user_id = auth.uid())
  );

CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_recent_order(_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = _order_id
      AND o.created_at > now() - interval '10 minutes'
      AND (o.user_id IS NULL OR o.user_id = auth.uid())
  )
$$;

GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_recent_order(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "anyone create order items" ON public.order_items;
DROP POLICY IF EXISTS "create order items for own order" ON public.order_items;

CREATE POLICY "create order items for own order" ON public.order_items
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    quantity > 0
    AND unit_price >= 0
    AND private.is_recent_order(order_id)
  );

-- Bảng đánh giá sản phẩm (tránh lỗi 404 product_reviews)
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL
);
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access" ON public.product_reviews;
DROP POLICY IF EXISTS "Allow public insert access" ON public.product_reviews;
CREATE POLICY "Allow public read access" ON public.product_reviews FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.product_reviews FOR INSERT WITH CHECK (true);
GRANT SELECT, INSERT ON public.product_reviews TO anon, authenticated;

-- RPC tạo đơn (bypass RLS) — website gọi hàm này khi đặt hàng
CREATE OR REPLACE FUNCTION public.create_store_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_note text,
  p_total numeric,
  p_user_id uuid DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid := gen_random_uuid();
  v_item jsonb;
  v_pid uuid;
BEGIN
  IF length(trim(p_customer_name)) < 1 OR length(p_customer_name) > 200 THEN
    RAISE EXCEPTION 'invalid customer_name';
  END IF;
  IF length(trim(p_customer_phone)) < 3 OR length(p_customer_phone) > 30 THEN
    RAISE EXCEPTION 'invalid customer_phone';
  END IF;
  IF length(trim(p_customer_address)) < 1 OR length(p_customer_address) > 500 THEN
    RAISE EXCEPTION 'invalid customer_address';
  END IF;
  IF p_total < 0 THEN
    RAISE EXCEPTION 'invalid total';
  END IF;

  IF p_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    p_user_id := NULL;
  END IF;

  INSERT INTO public.orders (id, customer_name, customer_phone, customer_address, note, total, user_id)
  VALUES (
    v_order_id,
    trim(p_customer_name),
    trim(p_customer_phone),
    trim(p_customer_address),
    NULLIF(trim(p_note), ''),
    p_total,
    p_user_id
  );

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_pid := NULL;
    IF (v_item->>'product_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_pid := (v_item->>'product_id')::uuid;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity, selected_color, selected_size)
    VALUES (
      v_order_id,
      v_pid,
      v_item->>'product_name',
      (v_item->>'unit_price')::numeric,
      GREATEST(1, (v_item->>'quantity')::int),
      NULLIF(v_item->>'selected_color', ''),
      NULLIF(v_item->>'selected_size', '')
    );
  END LOOP;

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_store_order(text, text, text, text, numeric, uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_store_order(text, text, text, text, numeric, uuid, jsonb) TO anon, authenticated;
