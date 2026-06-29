import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';

// Khởi tạo ứng dụng Express
const app = express();

// Middleware cấu hình CORS để cho phép Frontend (Vite) gọi API từ cổng khác
// Ví dụ: Frontend chạy ở http://localhost:8080 gọi tới API ở cổng 5000
app.use(cors({
  origin: '*', // Trong thực tế production nên cấu hình cụ thể tên miền của frontend
  credentials: true,
}));

// Middleware tự động phân tích dữ liệu JSON gửi lên trong body của Request
app.use(express.json());

// Tích hợp toàn bộ các Route API bảo mật bên dưới tiền tố /api
app.use('/api', apiRouter);

// Trang chào mặc định khi truy cập trực tiếp địa chỉ gốc của server
app.get('/', (req, res) => {
  res.status(200).send(`
    <div style="font-family: sans-serif; text-align: center; padding: 50px; background: #fafafa; border-radius: 12px; max-width: 600px; margin: 40px auto; box-shadow: 0 4px 12px rgba(0,0,0,0.05)">
      <h1 style="color: #c1121f">N&N Studio Backend API</h1>
      <p style="color: #666; font-size: 16px">Hệ thống quản lý dữ liệu sản phẩm, đơn hàng và bảo mật tài khoản.</p>
      <div style="margin: 20px 0; border: 1px solid #eee; border-radius: 8px; padding: 15px; background: #fff; display: inline-block">
        <code style="font-weight: bold; color: #333">Status: ACTIVE 🟢</code>
      </div>
      <p style="font-size: 12px; color: #999">Được xây dựng bởi Senior Backend Developer</p>
    </div>
  `);
});

// Middleware xử lý và bắt lỗi tập trung (phải khai báo cuối cùng sau tất cả các routes)
app.use(errorHandler);

// Bắt đầu lắng nghe kết nối từ client
app.listen(config.port, () => {
  console.log(`===========================================================`);
  console.log(`🚀 N&N Studio Backend Server đã được khởi chạy thành công!`);
  console.log(`📡 Địa chỉ lắng nghe API: http://localhost:${config.port}`);
  console.log(`===========================================================`);
});
