-- ============================================================
-- FULL DATABASE SETUP FOR N&N STUDIO
-- Dán toàn bộ file này vào Supabase SQL Editor -> Run (Bấm nút xanh)
-- ============================================================

-- 1. Tạo Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'user');
  END IF;
END
$$;

-- 2. Tạo bảng user_roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- 3. Tạo bảng profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tạo bảng products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url TEXT,
  category TEXT,
  stock INT NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT false,
  sku TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Tạo bảng product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_images_product_id_idx ON public.product_images(product_id);

-- 6. Tạo bảng product_colors
CREATE TABLE IF NOT EXISTS public.product_colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  hex TEXT NOT NULL DEFAULT '#000000',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_colors_product_id_idx ON public.product_colors(product_id);

-- 7. Tạo bảng product_sizes
CREATE TABLE IF NOT EXISTS public.product_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_sizes_product_id_idx ON public.product_sizes(product_id);

-- 8. Tạo bảng orders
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

-- 9. Tạo bảng order_items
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
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON public.order_items(order_id);

-- 10. Tạo bảng product_reviews
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  rating INT CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. Bật Row Level Security (RLS) cho tất cả các bảng
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- 12. Helper function check role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ 
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- 13. Quyền cho bảng user_roles
DROP POLICY IF EXISTS "users view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 14. Quyền cho bảng profiles
DROP POLICY IF EXISTS "users view own profile" ON public.profiles;
DROP POLICY IF EXISTS "users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "users insert own profile" ON public.profiles;
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- 15. Quyền cho bảng products
DROP POLICY IF EXISTS "anyone view products" ON public.products;
DROP POLICY IF EXISTS "admins insert products" ON public.products;
DROP POLICY IF EXISTS "admins update products" ON public.products;
DROP POLICY IF EXISTS "admins delete products" ON public.products;
CREATE POLICY "anyone view products" ON public.products FOR SELECT USING (true);
CREATE POLICY "admins insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update products" ON public.products FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete products" ON public.products FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 16. Quyền cho bảng product_images
DROP POLICY IF EXISTS "anyone view product images" ON public.product_images;
DROP POLICY IF EXISTS "admins insert product images" ON public.product_images;
DROP POLICY IF EXISTS "admins update product images" ON public.product_images;
DROP POLICY IF EXISTS "admins delete product images" ON public.product_images;
CREATE POLICY "anyone view product images" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "admins insert product images" ON public.product_images FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update product images" ON public.product_images FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete product images" ON public.product_images FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 17. Quyền cho bảng product_colors
DROP POLICY IF EXISTS "anyone view product colors" ON public.product_colors;
DROP POLICY IF EXISTS "admins insert product colors" ON public.product_colors;
DROP POLICY IF EXISTS "admins update product colors" ON public.product_colors;
DROP POLICY IF EXISTS "admins delete product colors" ON public.product_colors;
CREATE POLICY "anyone view product colors" ON public.product_colors FOR SELECT USING (true);
CREATE POLICY "admins insert product colors" ON public.product_colors FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update product colors" ON public.product_colors FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete product colors" ON public.product_colors FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 18. Quyền cho bảng product_sizes
DROP POLICY IF EXISTS "anyone view product sizes" ON public.product_sizes;
DROP POLICY IF EXISTS "admins insert product sizes" ON public.product_sizes;
DROP POLICY IF EXISTS "admins update product sizes" ON public.product_sizes;
DROP POLICY IF EXISTS "admins delete product sizes" ON public.product_sizes;
CREATE POLICY "anyone view product sizes" ON public.product_sizes FOR SELECT USING (true);
CREATE POLICY "admins insert product sizes" ON public.product_sizes FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update product sizes" ON public.product_sizes FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete product sizes" ON public.product_sizes FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 19. Quyền cho bảng orders
GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
DROP POLICY IF EXISTS "anyone create order" ON public.orders;
DROP POLICY IF EXISTS "create order with valid info" ON public.orders;
DROP POLICY IF EXISTS "users view own orders" ON public.orders;
DROP POLICY IF EXISTS "admins update orders" ON public.orders;
DROP POLICY IF EXISTS "admins delete orders" ON public.orders;
CREATE POLICY "create order with valid info" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (
  length(customer_name) BETWEEN 1 AND 200 AND length(customer_phone) BETWEEN 3 AND 30 AND length(customer_address) BETWEEN 1 AND 500 AND total >= 0 AND (user_id IS NULL OR user_id = auth.uid())
);
CREATE POLICY "users view own orders" ON public.orders FOR SELECT TO anon, authenticated USING (user_id IS NULL OR user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete orders" ON public.orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 20. Quyền cho bảng order_items
GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated;
CREATE OR REPLACE FUNCTION private.is_recent_order(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o WHERE o.id = _order_id AND o.created_at > now() - interval '10 minutes' AND (o.user_id IS NULL OR o.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  );
$$;
GRANT EXECUTE ON FUNCTION private.is_recent_order(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "anyone create order items" ON public.order_items;
DROP POLICY IF EXISTS "create order items for own order" ON public.order_items;
DROP POLICY IF EXISTS "view own order items" ON public.order_items;
CREATE POLICY "create order items for own order" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (quantity > 0 AND unit_price >= 0 AND private.is_recent_order(order_id));
CREATE POLICY "view own order items" ON public.order_items FOR SELECT TO anon, authenticated USING (private.is_recent_order(order_id) OR public.has_role(auth.uid(), 'admin'));

-- 21. Quyền cho bảng product_reviews
DROP POLICY IF EXISTS "Allow public read access" ON public.product_reviews;
DROP POLICY IF EXISTS "Allow public insert access" ON public.product_reviews;
CREATE POLICY "Allow public read access" ON public.product_reviews FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.product_reviews FOR INSERT WITH CHECK (true);

-- 22. Hàm tạo đơn (website gọi khi checkout)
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

-- 23. Trigger tự động tạo profile và thăng chức admin cho tài khoản khampongptn08@gmail.com
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Khampong PTN'), COALESCE(NEW.raw_user_meta_data->>'phone', '+84 35 259 3283'))
  ON CONFLICT (id) DO NOTHING;

  IF LOWER(NEW.email) = 'khampongptn08@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Thăng chức tài khoản khampongptn08@gmail.com hiện tại nếu đã đăng ký trước đó
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (id, full_name, phone)
SELECT id, 'Khampong PTN', '+84 35 259 3283' FROM auth.users WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT (id) DO NOTHING;

-- Trigger set_updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS products_updated_at ON public.products;
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Tải lại schema
NOTIFY pgrst, 'reload schema';
