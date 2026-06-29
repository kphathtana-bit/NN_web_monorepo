CREATE OR REPLACE FUNCTION public.is_recent_order(_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = _order_id
      AND o.created_at > now() - interval '10 minutes'
      AND (o.user_id IS NULL OR o.user_id = auth.uid())
  )
$$;

DROP POLICY IF EXISTS "create order items for own order" ON public.order_items;
CREATE POLICY "create order items for own order"
ON public.order_items
FOR INSERT
TO anon, authenticated
WITH CHECK (quantity > 0 AND unit_price >= 0 AND public.is_recent_order(order_id));