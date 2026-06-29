-- ============================================================
-- CHẠY TOÀN BỘ FILE NÀY (Supabase SQL Editor → Run)
-- Sửa lỗi: relation "public.order_items" does not exist
-- ============================================================

-- 1. Tạo bảng orders (nếu chưa có)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  note TEXT,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tạo bảng order_items (nếu chưa có)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  quantity INT NOT NULL,
  selected_color TEXT,
  selected_size TEXT
);

-- Cột màu/size (nếu bảng đã có từ trước nhưng thiếu cột)
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS selected_color TEXT;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS selected_size TEXT;

-- 3. Bật RLS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 4. Quyền cho khách đặt hàng
GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;

-- 5. Policy orders
DROP POLICY IF EXISTS "anyone create order" ON public.orders;
DROP POLICY IF EXISTS "create order with valid info" ON public.orders;
DROP POLICY IF EXISTS "users view own orders" ON public.orders;

CREATE POLICY "create order with valid info" ON public.orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(customer_name) BETWEEN 1 AND 200
    AND length(customer_phone) BETWEEN 3 AND 30
    AND length(customer_address) BETWEEN 1 AND 500
    AND total >= 0
    AND (user_id IS NULL OR user_id = auth.uid())
  );

CREATE POLICY "users view own orders" ON public.orders
  FOR SELECT TO anon, authenticated
  USING (user_id IS NULL OR user_id = auth.uid());

-- 6. Helper + policy order_items
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_recent_order(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = _order_id AND o.created_at > now() - interval '10 minutes'
      AND (o.user_id IS NULL OR o.user_id = auth.uid())
  );
$$;

GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_recent_order(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "anyone create order items" ON public.order_items;
DROP POLICY IF EXISTS "create order items for own order" ON public.order_items;
DROP POLICY IF EXISTS "view own order items" ON public.order_items;

CREATE POLICY "create order items for own order" ON public.order_items
  FOR INSERT TO anon, authenticated
  WITH CHECK (quantity > 0 AND unit_price >= 0 AND private.is_recent_order(order_id));

CREATE POLICY "view own order items" ON public.order_items
  FOR SELECT TO anon, authenticated
  USING (private.is_recent_order(order_id));

-- 7. Hàm tạo đơn (website gọi khi checkout)
CREATE OR REPLACE FUNCTION public.create_store_order(
  p_customer_name text, p_customer_phone text, p_customer_address text,
  p_note text, p_total numeric, p_user_id uuid DEFAULT NULL, p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_order_id uuid := gen_random_uuid(); v_item jsonb; v_pid uuid;
BEGIN
  IF p_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    p_user_id := NULL;
  END IF;

  INSERT INTO public.orders (id, customer_name, customer_phone, customer_address, note, total, user_id)
  VALUES (v_order_id, trim(p_customer_name), trim(p_customer_phone), trim(p_customer_address),
    NULLIF(trim(p_note), ''), p_total, p_user_id);

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_pid := NULL;
    IF (v_item->>'product_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_pid := (v_item->>'product_id')::uuid;
    END IF;
    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity, selected_color, selected_size)
    VALUES (v_order_id, v_pid, v_item->>'product_name', (v_item->>'unit_price')::numeric,
      GREATEST(1, (v_item->>'quantity')::int), NULLIF(v_item->>'selected_color', ''), NULLIF(v_item->>'selected_size', ''));
  END LOOP;
  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_store_order(text,text,text,text,numeric,uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_store_order(text,text,text,text,numeric,uuid,jsonb) TO anon, authenticated;
