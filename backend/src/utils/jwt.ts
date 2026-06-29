import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

// Định nghĩa cấu trúc dữ liệu sẽ được lưu trong token payload
export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

/**
 * Hàm tạo Access Token dùng để truy cập các tài nguyên bảo mật
 * Hết hạn sau 15 phút, giúp tăng tính bảo mật cho hệ thống.
 */
export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiresIn as any,
  });
};

/**
 * Hàm tạo Refresh Token dùng để lấy Access Token mới mà không cần đăng nhập lại
 * Hết hạn sau 7 ngày, được lưu trữ an toàn dưới client.
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshExpiresIn as any,
  });
};

/**
 * Hàm xác minh tính hợp lệ của Access Token
 * Trả về Payload nếu token hợp lệ, ngược lại sẽ quẹt lỗi.
 */
export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.jwtAccessSecret) as TokenPayload;
};

/**
 * Hàm xác minh tính hợp lệ của Refresh Token
 * Được sử dụng khi người dùng yêu cầu cấp mới Access Token.
 */
export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, config.jwtRefreshSecret) as TokenPayload;
};
