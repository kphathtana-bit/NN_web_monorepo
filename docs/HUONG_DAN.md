# LaoStyle — Hướng dẫn chạy local

## Yêu cầu
- Node.js 18+ hoặc Bun

## Cài đặt
```bash
npm install
# hoặc
bun install
```

## Chạy dev
```bash
npm run dev
```
Mở http://localhost:8080

## Lưu ý
- File `.env` đã được kèm sẵn (chứa kết nối backend). KHÔNG xóa.
- Đăng nhập admin: /admin/login
  - Email: khampongptn08@gmail.com
  - Mật khẩu: Kp123456789^_^

## Build production
```bash
npm run build
npm run preview
```

---

## 🛠️ Hướng dẫn Cấu hình Database & Notion Sync (Lao/Vietnamese)

### 1. Tạo Bảng Đánh Giá (`product_reviews`) trên Supabase
Hãy truy cập **Supabase Dashboard -> SQL Editor** và chạy đoạn lệnh sau để tạo bảng đánh giá sản phẩm:

```sql
-- Tạo bảng product_reviews
CREATE TABLE IF NOT EXISTS public.product_reviews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Bật RLS (Row Level Security)
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- Tạo chính sách cho phép mọi người đọc đánh giá
CREATE POLICY "Allow public read access" ON public.product_reviews
    FOR SELECT USING (true);

-- Tạo chính sách cho phép mọi người gửi đánh giá
CREATE POLICY "Allow public insert access" ON public.product_reviews
    FOR INSERT WITH CHECK (true);
```

*(Lưu ý: Nếu bảng chưa được tạo ở Supabase, website sẽ tự động lưu đánh giá vào **LocalStorage** của trình duyệt một cách mượt mà để bạn kiểm tra thử ngay lập tức!)*

---

### 2. Cấu hình Đồng bộ Đơn hàng lên Notion (Notion Sync)
Để các đơn hàng tự động đồng bộ sang database của Notion mỗi khi khách hàng thanh toán hoặc Admin chỉnh sửa trạng thái đơn hàng:

1. Tạo một **Notion Integration** tại [developers.notion.com](https://developers.notion.com/) và lấy `Internal Integration Token`.
2. Tạo một **Database** trong Notion của bạn với các cột (Properties) sau:
   - **Name** (Loại: Title) — Dùng lưu *Order ID*
   - **Customer Name** (Loại: Text) — Dùng lưu *Tên khách hàng*
   - **Phone** (Loại: Phone) — Dùng lưu *Số điện thoại*
   - **Address** (Loại: Text) — Dùng lưu *Địa chỉ*
   - **Total** (Loại: Number) — Dùng lưu *Tổng tiền*
   - **Status** (Loại: Select) — Thêm các lựa chọn: `pending`, `shipping`, `completed`, `cancelled`
   - **Note** (Loại: Text) — Dùng lưu *Ghi chú*
   - **Items** (Loại: Text) — Dùng lưu *Thông tin sản phẩm đã mua*
3. **Chia sẻ (Connect)** database Notion này với Integration bạn vừa tạo ở bước 1.
4. Lấy `Database ID` từ đường dẫn (URL) của trang Notion database của bạn.
5. Thiết lập 2 biến môi trường này cho các Supabase Edge Functions bằng cách chạy lệnh CLI hoặc điền trực tiếp trong **Settings -> Edge Functions** trên Supabase Dashboard:

```bash
supabase secrets set NOTION_INTEGRATION_TOKEN="your_notion_token_here" NOTION_DATABASE_ID="your_database_id_here"
```

