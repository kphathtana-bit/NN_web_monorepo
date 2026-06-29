CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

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
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_recent_order(uuid) TO anon, authenticated;

ALTER POLICY "users view own roles" ON public.user_roles
USING ((auth.uid() = user_id) OR private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins manage roles" ON public.user_roles
USING (private.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "users view own profile" ON public.profiles
USING ((auth.uid() = id) OR private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins insert products" ON public.products
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins update products" ON public.products
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins delete products" ON public.products
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins insert product images" ON public.product_images
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins update product images" ON public.product_images
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins delete product images" ON public.product_images
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins insert product colors" ON public.product_colors
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins update product colors" ON public.product_colors
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins delete product colors" ON public.product_colors
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins insert product sizes" ON public.product_sizes
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins update product sizes" ON public.product_sizes
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins delete product sizes" ON public.product_sizes
USING (private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "admins update orders" ON public.orders
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "admins delete orders" ON public.orders
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
ALTER POLICY "users view own orders" ON public.orders
USING ((auth.uid() = user_id) OR private.has_role(auth.uid(), 'admin'::public.app_role));

ALTER POLICY "create order items for own order" ON public.order_items
WITH CHECK ((quantity > 0) AND (unit_price >= 0) AND private.is_recent_order(order_id));
ALTER POLICY "view own order items" ON public.order_items
USING (EXISTS (
  SELECT 1
  FROM public.orders o
  WHERE o.id = order_items.order_id
    AND ((o.user_id = auth.uid()) OR private.has_role(auth.uid(), 'admin'::public.app_role))
));

DROP FUNCTION IF EXISTS public.is_recent_order(uuid);
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);