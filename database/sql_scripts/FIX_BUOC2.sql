-- ============================================================
-- CHẠY FILE NÀY (bảng orders + order_items đã có rồi)
-- Copy TOÀN BỘ → Supabase SQL Editor → Run
-- ============================================================

-- Cho phép khách tạo đơn (đơn giản, chắc chắn hoạt động)
GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone create order" ON public.orders;
DROP POLICY IF EXISTS "create order with valid info" ON public.orders;
DROP POLICY IF EXISTS "checkout insert orders" ON public.orders;

CREATE POLICY "checkout insert orders" ON public.orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "anyone create order items" ON public.order_items;
DROP POLICY IF EXISTS "create order items for own order" ON public.order_items;
DROP POLICY IF EXISTS "checkout insert order items" ON public.order_items;

CREATE POLICY "checkout insert order items" ON public.order_items
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Hàm tạo đơn 1 lần (cả order + items)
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
  INSERT INTO public.orders (id, customer_name, customer_phone, customer_address, note, total, user_id)
  VALUES (
    v_order_id,
    trim(p_customer_name),
    trim(p_customer_phone),
    trim(p_customer_address),
    NULLIF(trim(COALESCE(p_note, '')), ''),
    p_total,
    p_user_id
  );

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_pid := NULL;
    IF (v_item->>'product_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_pid := (v_item->>'product_id')::uuid;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity, selected_color, selected_size)
    VALUES (
      v_order_id,
      v_pid,
      COALESCE(v_item->>'product_name', 'Item'),
      COALESCE((v_item->>'unit_price')::numeric, 0),
      GREATEST(1, COALESCE((v_item->>'quantity')::int, 1)),
      NULLIF(v_item->>'selected_color', ''),
      NULLIF(v_item->>'selected_size', '')
    );
  END LOOP;

  RETURN v_order_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_store_order(text, text, text, text, numeric, uuid, jsonb) TO anon, authenticated;

-- Báo Supabase API tải lại schema
NOTIFY pgrst, 'reload schema';
