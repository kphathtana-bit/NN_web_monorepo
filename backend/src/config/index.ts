import dotenv from 'dotenv';
import path from 'path';

// Load biến môi trường từ file .env ở thư mục hiện tại
dotenv.config();

// Khởi tạo các cấu hình tập trung cho toàn hệ thống backend
export const config = {
  // Cổng kết nối chạy server (mặc định là 5000)
  port: process.env.PORT || 5000,
  
  // Khóa bí mật dùng để ký và xác thực Access Token (hạn ngắn, ví dụ: 15 phút)
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'default_access_secret_123',
  
  // Khóa bí mật dùng để ký và xác thực Refresh Token (hạn dài, ví dụ: 7 ngày)
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret_123',
  
  // Thời gian hết hạn của Access Token
  jwtAccessExpiresIn: '15m',
  
  // Thời gian hết hạn của Refresh Token
  jwtRefreshExpiresIn: '7d',
};
