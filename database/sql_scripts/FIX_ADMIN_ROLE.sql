-- ============================================================
-- FIX QUYỀN ADMIN CHO TÀI KHOẢN khampongptn08@gmail.com
-- Copy TOÀN BỘ file này -> Supabase SQL Editor -> Run
-- ============================================================

-- 1. Xác thực email (để đảm bảo không bị chặn bởi các cơ chế auth)
UPDATE auth.users 
SET email_confirmed_at = now() 
WHERE email_confirmed_at IS NULL 
  AND LOWER(email) = 'khampongptn08@gmail.com';

-- 2. Đưa tài khoản khampongptn08@gmail.com vào danh sách Admin tối cao
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Tạo thông tin cá nhân (Profile) cho tài khoản admin nếu chưa có
INSERT INTO public.profiles (id, full_name, phone)
SELECT id, 'Khampong PTN (Chính Chủ)', '+84 35 259 3283'
FROM auth.users
WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT (id) DO NOTHING;

-- 4. Đảm bảo bucket hình ảnh cho phép cả khách và admin tải lên/xem hình
-- Nếu bạn muốn phân quyền chặt chẽ hơn, hãy dùng RLS chính thức.
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Tải lại Schema để Supabase cập nhật bản nhớ đệm
NOTIFY pgrst, 'reload schema';
