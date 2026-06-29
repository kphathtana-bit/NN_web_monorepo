-- ==========================================================
-- FULL DATABASE SETUP FOR N&N STUDIO (SELF-CLEANING VERSION)
-- Run this entire file in your Supabase SQL Editor.
-- It will safely clean up old partial tables/types and recreate them.
-- ==========================================================

-- 1. DON DEP CAC BANG VA KIEU CU NEU CO (TRANH LOI ALREADY EXISTS)
DROP TABLE IF EXISTS public.product_reviews CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.product_sizes CASCADE;
DROP TABLE IF EXISTS public.product_colors CASCADE;
DROP TABLE IF EXISTS public.product_images CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TYPE IF EXISTS public.app_role CASCADE;

-- ==========================================================
-- 2. KHOI TAO CAU TRUC BANG MOI
-- ==========================================================

-- Migrations from: 20260504183724_76cdf9f3-a0e2-471b-97da-1ff3f04c42f3.sql
-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url TEXT,
  category TEXT,
  stock INT NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone view products" ON public.products FOR SELECT USING (true);
CREATE POLICY "admins insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update products" ON public.products FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete products" ON public.products FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Orders
CREATE TABLE public.orders (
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
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone create order" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "users view own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete orders" ON public.orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  quantity INT NOT NULL
);
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone create order items" ON public.order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "view own order items" ON public.order_items FOR SELECT USING (
  EXISTS(SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
);

-- updated_at trigger for products
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Migrations from: 20260504183757_43afcbb8-7cd1-46c7-9483-bb8e9aaf693c.sql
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

-- Migrations from: 20260510013140_70444e9d-6d55-4a1c-938f-57442aa9b21c.sql

UPDATE auth.users SET email_confirmed_at = now() WHERE email_confirmed_at IS NULL AND email IN ('khampongphathtan01@gmail.com','khampongphathtana01@gmail.com');

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM auth.users
WHERE email IN ('khampongphathtan01@gmail.com','khampongphathtana01@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;


-- Migrations from: 20260510023647_570cb1cc-663e-4bd4-a073-78cc966af37e.sql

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


-- Migrations from: 20260512041910_9963f1b7-1f26-491c-8cd1-61fe324807fa.sql
GRANT SELECT, INSERT ON public.orders TO anon, authenticated;
GRANT UPDATE, DELETE ON public.orders TO authenticated;
GRANT SELECT, INSERT ON public.order_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_colors TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_sizes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;

-- Migrations from: 20260512043013_9a20ec01-d1f3-4cf4-8f7b-9cced7b1fee8.sql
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

-- Migrations from: 20260512043032_77e5a36b-f629-4de4-9d79-8cb6fdbafbf6.sql
REVOKE EXECUTE ON FUNCTION public.is_recent_order(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;

-- Migrations from: 20260513162226_16d34feb-932b-41b1-89e4-89090f1f7238.sql
GRANT EXECUTE ON FUNCTION public.is_recent_order(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO anon, authenticated;

-- Migrations from: 20260513162355_16d4542d-e3a1-4a7a-8166-5fece40275d4.sql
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

-- Migrations from: 20260517023257_e9fb500e-05f2-4f37-980c-1a830eb530a7.sql
-- Tạo bucket công khai chứa ảnh sản phẩm
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Mọi người đều xem được ảnh
create policy "Public read product-images"
on storage.objects for select
using (bucket_id = 'product-images');

-- Chỉ admin được upload (kiểm tra trực tiếp trong bảng user_roles)
create policy "Admin upload product-images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);

-- Chỉ admin được cập nhật
create policy "Admin update product-images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);

-- Chỉ admin được xoá
create policy "Admin delete product-images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);


-- Migrations from: 20260521080000_add_sku_to_products.sql
-- Migration: Add SKU column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sku TEXT;


-- Migrations from: 20260521120000_fix_checkout_rls.sql
-- Fix guest checkout: allow anon to insert orders and order_items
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

-- Ensure is_recent_order helper exists for order_items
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


-- Database fixes and store helper functions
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


-- Storage buckets and RLS policies
-- ============================================================
-- CHẠY TOÀN BỘ FILE NÀY TRONG SUPABASE SQL EDITOR (Run)
-- Mục đích: Tạo bucket "product-images" và thiết lập quyền (RLS) để có thể upload ảnh lên.
-- ============================================================

-- 1. Tạo bucket "product-images" ở chế độ công khai (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Bật Row Level Security (RLS) cho bảng objects của storage (nếu chưa bật)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Xóa các chính sách cũ (nếu có) để tránh xung đột
DROP POLICY IF EXISTS "Allow public insert into product-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public select from product-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public delete from product-images" ON storage.objects;

-- 4. Cho phép mọi người (anon & authenticated) tải ảnh lên (INSERT)
CREATE POLICY "Allow public insert into product-images" ON storage.objects
    FOR INSERT TO anon, authenticated
    WITH CHECK (bucket_id = 'product-images');

-- 5. Cho phép mọi người xem ảnh công khai (SELECT)
CREATE POLICY "Allow public select from product-images" ON storage.objects
    FOR SELECT TO anon, authenticated
    USING (bucket_id = 'product-images');

-- 6. Cho phép cập nhật hoặc xóa ảnh trong bucket này (ALL/DELETE)
CREATE POLICY "Allow public delete from product-images" ON storage.objects
    FOR ALL TO anon, authenticated
    USING (bucket_id = 'product-images');


-- Product reviews schema
CREATE TABLE IF NOT EXISTS public.product_reviews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON public.product_reviews;
CREATE POLICY "Allow public read access" ON public.product_reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert access" ON public.product_reviews;
CREATE POLICY "Allow public insert access" ON public.product_reviews FOR INSERT WITH CHECK (true);
