-- ============================================================
-- AUTO-PROMOTE ADMIN FOR N&N STUDIO
-- Copy TOÀN BỘ file này -> Supabase SQL Editor -> Run
-- ============================================================

-- 1. Cập nhật trigger tự động gán quyền Admin khi tài khoản khampongptn08@gmail.com đăng ký mới
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Tạo profile từ metadata đăng ký
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Khampong PTN'), 
    COALESCE(NEW.raw_user_meta_data->>'phone', '+84 35 259 3283')
  )
  ON CONFLICT (id) DO NOTHING;

  -- Nếu email là khampongptn08@gmail.com thì tự động cấp quyền admin
  IF LOWER(NEW.email) = 'khampongptn08@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Thăng cấp tài khoản khampongptn08@gmail.com thành Admin nếu tài khoản này ĐÃ ĐƯỢC TẠO TRƯỚC ĐÓ trong hệ thống auth
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Tạo profile cho tài khoản cũ nếu chưa có
INSERT INTO public.profiles (id, full_name, phone)
SELECT id, 'Khampong PTN', '+84 35 259 3283'
FROM auth.users
WHERE LOWER(email) = 'khampongptn08@gmail.com'
ON CONFLICT (id) DO NOTHING;

-- Tải lại schema
NOTIFY pgrst, 'reload schema';
