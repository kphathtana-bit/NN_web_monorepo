CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

DROP POLICY "anyone create order" ON public.orders;
CREATE POLICY "create order with valid info" ON public.orders FOR INSERT
  WITH CHECK (
    length(customer_name) BETWEEN 1 AND 200
    AND length(customer_phone) BETWEEN 3 AND 30
    AND length(customer_address) BETWEEN 1 AND 500
    AND total >= 0
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY "anyone create order items" ON public.order_items;
CREATE POLICY "create order items for own order" ON public.order_items FOR INSERT
  WITH CHECK (
    quantity > 0 AND unit_price >= 0
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND o.created_at > now() - interval '5 minutes'
        AND (o.user_id IS NULL OR o.user_id = auth.uid())
    )
  );