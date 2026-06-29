
-- Wipe old data
TRUNCATE public.order_items, public.orders, public.products RESTART IDENTITY CASCADE;
DELETE FROM public.user_roles;

-- Product images (multiple per product)
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.product_images(product_id);
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone view product images" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "admins insert product images" ON public.product_images FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "admins update product images" ON public.product_images FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete product images" ON public.product_images FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

-- Product colors (optional)
CREATE TABLE public.product_colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  hex text NOT NULL DEFAULT '#000000',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.product_colors(product_id);
ALTER TABLE public.product_colors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone view product colors" ON public.product_colors FOR SELECT USING (true);
CREATE POLICY "admins insert product colors" ON public.product_colors FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "admins update product colors" ON public.product_colors FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete product colors" ON public.product_colors FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

-- Product sizes (optional)
CREATE TABLE public.product_sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.product_sizes(product_id);
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone view product sizes" ON public.product_sizes FOR SELECT USING (true);
CREATE POLICY "admins insert product sizes" ON public.product_sizes FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "admins update product sizes" ON public.product_sizes FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete product sizes" ON public.product_sizes FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

-- Order items: store selected color/size
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS selected_color text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS selected_size text;
