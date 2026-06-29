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
