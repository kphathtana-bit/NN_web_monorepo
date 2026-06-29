import { Response, NextFunction } from 'express';
import { OrderService } from '../services/order.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';

export class OrderController {
  /**
   * Đặt hàng / Thanh toán giỏ hàng (Checkout)
   */
  static async checkout(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // Nếu user đã đăng nhập bằng JWT, truyền kèm id tài khoản của họ
      const userId = req.user?.userId;
      
      const order = await OrderService.checkout(req.body, userId);
      
      return res.status(201).json({
        success: true,
        message: 'Đặt hàng thành công! Đơn hàng đang được chờ xét duyệt.',
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xem danh sách các đơn đặt hàng
   */
  static async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // Nếu là Admin, xem được toàn bộ đơn hàng
      // Nếu là User thường, chỉ xem đơn hàng của chính mình
      const isAdmin = req.user?.role === 'admin';
      const userId = isAdmin ? undefined : req.user?.userId;

      const orders = await OrderService.getAll(userId);
      return res.status(200).json({
        success: true,
        count: orders.length,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xem chi tiết một đơn đặt hàng bằng ID
   */
  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const isAdmin = req.user?.role === 'admin';
      const userId = isAdmin ? undefined : req.user?.userId;

      const order = await OrderService.getById(req.params.id, userId);
      return res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật trạng thái của đơn hàng (Admin)
   */
  static async updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const updatedOrder = await OrderService.updateStatus(req.params.id, status);
      
      return res.status(200).json({
        success: true,
        message: `Cập nhật trạng thái đơn hàng thành ${status} thành công!`,
        data: updatedOrder,
      });
    } catch (error) {
      next(error);
    }
  }
}
