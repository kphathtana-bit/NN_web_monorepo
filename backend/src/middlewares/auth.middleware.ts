import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt.js';

// Mở rộng interface Request của Express để lưu thông tin user đã đăng nhập
export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/**
 * Middleware kiểm tra và giải mã JWT Access Token từ Header của Request
 */
export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    // Lấy chuỗi Authorization từ Header (định dạng tiêu chuẩn: "Bearer <token>")
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Bạn chưa đăng nhập hoặc token không đúng định dạng Bearer.',
      });
    }

    // Tách token từ chuỗi
    const token = authHeader.split(' ')[1];
    
    // Tiến hành giải mã và xác minh chữ ký của Token
    const decoded = verifyAccessToken(token);
    
    // Gắn thông tin tài khoản đã giải mã vào req.user để các controller phía sau sử dụng
    req.user = decoded;
    
    // Cho phép request tiếp tục đi tới các xử lý tiếp theo
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Token đã hết hạn hoặc không hợp lệ. Vui lòng xác thực lại.',
    });
  }
};

/**
 * Middleware phân quyền chỉ cho phép tài khoản có quyền Admin truy cập
 */
export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  // Đầu tiên cần đi qua middleware requireAuth để giải mã user
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Không tìm thấy thông tin xác thực người dùng.',
    });
  }

  // Kiểm tra vai trò của tài khoản có phải là "admin" hay không
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Quyền truy cập bị từ chối. Chỉ quản trị viên mới được phép thực hiện chức năng này.',
    });
  }

  // Hợp lệ, đi tiếp tới controller
  next();
};
