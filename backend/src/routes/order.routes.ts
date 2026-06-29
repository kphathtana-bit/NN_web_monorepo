import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();

// Route thanh toán / tạo đơn hàng mới: POST /api/orders/checkout
// Cho phép cả khách vãng lai mua hàng hoặc khách đã đăng nhập (sử dụng requireAuth tùy chọn)
router.post('/checkout', (req, res, next) => {
  // Nếu có token Authorization trong Header, đi qua requireAuth để gán req.user
  if (req.headers.authorization) {
    return requireAuth(req, res, next);
  }
  next();
}, OrderController.checkout);

// --- Các API bên dưới yêu cầu tài khoản đã đăng nhập ---

// Route xem danh sách đơn hàng của người dùng (hoặc tất cả đơn hàng nếu là Admin): GET /api/orders
router.get('/', requireAuth, OrderController.getAll);

// Route xem chi tiết một đơn đặt hàng: GET /api/orders/:id
router.get('/:id', requireAuth, OrderController.getById);

// Route cập nhật trạng thái đơn hàng (chỉ dành cho Admin): PATCH /api/orders/:id/status
router.patch('/:id/status', requireAuth, requireAdmin, OrderController.updateStatus);

export default router;
