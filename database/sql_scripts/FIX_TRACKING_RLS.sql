-- ============================================================
-- CHẠY TOÀN BỘ FILE NÀY TRONG SUPABASE SQL EDITOR (Run)
-- Mục đích: Cho phép người dùng vô danh (anon) có thể truy vấn thông tin
-- đơn hàng khi họ quét mã QR để theo dõi trạng thái đơn hàng (Order Tracking).
-- ============================================================

-- 1. Cho phép truy vấn (SELECT) bảng orders công khai bằng UUID
DROP POLICY IF EXISTS "anyone view orders" ON public.orders;
DROP POLICY IF EXISTS "users view own orders" ON public.orders;
CREATE POLICY "anyone view orders" ON public.orders
    FOR SELECT TO anon, authenticated
    USING (true);

-- 2. Cho phép truy vấn (SELECT) bảng order_items công khai
DROP POLICY IF EXISTS "anyone view order items" ON public.order_items;
DROP POLICY IF EXISTS "view own order items" ON public.order_items;
CREATE POLICY "anyone view order items" ON public.order_items
    FOR SELECT TO anon, authenticated
    USING (true);
