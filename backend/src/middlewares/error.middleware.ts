import { Request, Response, NextFunction } from 'express';

// Lớp lỗi tùy chỉnh chứa HTTP status code để quăng lỗi thuận tiện
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    // Đảm bảo prototype chain chính xác khi extends class Error trong TS
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Middleware bắt lỗi tập trung (Global Error Handler) cho toàn bộ ứng dụng Express
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Lấy mã HTTP status code (mặc định là 500 - Lỗi máy chủ)
  const statusCode = err.statusCode || 500;
  
  // Lấy thông điệp lỗi
  const message = err.message || 'Đã xảy ra lỗi hệ thống nghiêm trọng.';

  // Ghi nhận log lỗi lên console hệ thống để tiện debug
  console.error(`[Error Handler] [${req.method}] ${req.path} -> Status: ${statusCode} | Msg: ${message}`);
  if (statusCode === 500) {
    console.error(err.stack);
  }

  // Trả về JSON phản hồi chuẩn hóa cho Client
  return res.status(statusCode).json({
    success: false,
    status: statusCode,
    message,
    // Chỉ trả về stack trace khi chạy ở môi trường development
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};
