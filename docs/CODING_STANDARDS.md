# N&N Studio — Coding Standards & Guidelines

Tài liệu này định nghĩa quy tắc đặt tên, cấu trúc tệp và quy chuẩn viết mã nguồn để đảm bảo toàn bộ thành viên trong đội phát triển (Team) viết code đồng nhất, dễ đọc, dễ bảo trì.

---

## 1. Quy tắc Đặt tên File và Thư mục (Naming Conventions)

### 1.1. Thư mục (Folders)
* **Quy tắc:** Sử dụng kiểu chữ **kebab-case** (chữ thường, cách nhau bằng dấu gạch ngang) cho tất cả các thư mục.
* *Ví dụ:* `product-card`, `database-scripts`, `auth-layout`.

### 1.2. File Giao diện React (Components / Pages)
* **Quy tắc:** Sử dụng kiểu chữ **PascalCase** (Viết hoa chữ cái đầu của mỗi từ) và đuôi mở rộng `.tsx`.
* *Ví dụ:* `ProductCard.tsx`, `AdminDashboard.tsx`, `Header.tsx`.

### 1.3. File Code logic / Function / Hook / Route
* **Quy tắc:** Sử dụng kiểu chữ **camelCase** (Viết thường chữ đầu tiên, viết hoa các chữ cái đầu của từ tiếp theo) và đuôi mở rộng `.ts` hoặc `.js` / `.mjs`.
* *Ví dụ:* `useCart.ts`, `formatKip.ts`, `auth.controller.ts`.

---

## 2. Quy tắc Tổ chức và Đặt File đúng vị trí

### 2.1. Quy tắc cấu trúc Component
* Nếu component **chỉ dùng cho một trang duy nhất**: Hãy đặt nó trực tiếp trong thư mục của trang đó.
* Nếu component **được tái sử dụng ở 2 trang trở lên**: Bắt buộc phải đưa vào `frontend/src/components/`.
* Các component giao diện cơ bản (nút bấm, ô nhập liệu, hộp thoại...) phải nằm trong `frontend/src/components/ui/` (sử dụng chuẩn Shadcn).

### 2.2. Xử lý logic nghiệp vụ API
* **Không viết trực tiếp câu lệnh truy vấn SQL/Prisma trong file Route.**
* Quy trình xử lý API chuẩn:
  1. `routes` nhận đường dẫn yêu cầu (Request URL).
  2. `middlewares` kiểm tra bảo mật (Xác thực JWT Token, phân quyền Admin).
  3. `controllers` kiểm soát dữ liệu đầu vào (Validation) và gọi hàm xử lý từ `services`.
  4. `services` trực tiếp truy vấn cơ sở dữ liệu qua Prisma và trả dữ liệu ngược lại cho controller.

---

## 3. Quy chuẩn viết mã nguồn (Coding Practices)

* **TypeScript:** Nghiêm cấm sử dụng kiểu dữ liệu `any`. Bắt buộc phải khai báo đầy đủ `Interface` hoặc `Type` cho các đối tượng dữ liệu.
* **Cảnh báo từ trình biên dịch:** Trước khi đẩy code lên Git (Commit), lập trình viên phải chạy lệnh `npm run lint` để kiểm tra lỗi và dọn dẹp sạch sẽ các cảnh báo dư thừa.
* **Biến môi trường:** Tuyệt đối không được ghi trực tiếp (hardcode) các thông tin nhạy cảm như Mật khẩu Database, API Key, JWT Secret vào code. Tất cả phải được khai báo qua file cấu hình môi trường `.env` và gọi qua `process.env` hoặc `import.meta.env`.
