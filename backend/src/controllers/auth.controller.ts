import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service.js';

export class AuthController {
  /**
   * Xử lý yêu cầu đăng ký người dùng
   */
  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.register(req.body);
      
      // Trả về kết quả đăng ký kèm token
      return res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản người dùng thành công!',
        data: result,
      });
    } catch (error) {
      // Chuyển lỗi sang middleware bắt lỗi tập trung xử lý
      next(error);
    }
  }

  /**
   * Xử lý yêu cầu đăng nhập
   */
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.login(req.body);

      return res.status(200).json({
        success: true,
        message: 'Đăng nhập thành công! Chào mừng trở lại.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xử lý làm mới (Refresh) Access Token khi sắp hết hạn
   */
  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      // Lấy refresh token từ body
      const { refreshToken } = req.body;
      const result = await AuthService.refresh(refreshToken);

      return res.status(200).json({
        success: true,
        message: 'Cấp mới Access Token thành công!',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Gửi yêu cầu thăng chức lên Admin (Cần xác thực của chính chủ)
   */
  static async requestAdmin(req: any, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.requestAdmin(req.user.userId);
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đồng ý phê duyệt thăng chức Admin (Bấm link xác nhận)
   */
  static async approveAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.query.token as string;
      const htmlResponse = await AuthService.approveAdmin(token);
      return res.status(200).send(htmlResponse);
    } catch (error) {
      next(error);
    }
  }
}
