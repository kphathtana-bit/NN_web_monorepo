import { Router } from 'express';
import authRoutes from './auth.routes.js';
import productRoutes from './product.routes.js';
import orderRoutes from './order.routes.js';

const router = Router();

// Tích hợp nhánh API Xác thực tài khoản: /api/auth
router.use('/auth', authRoutes);

// Tích hợp nhánh API Sản phẩm: /api/products
router.use('/products', productRoutes);

// Tích hợp nhánh API Đơn đặt hàng & Giỏ hàng: /api/orders
router.use('/orders', orderRoutes);

// Phản hồi cơ bản kiểm tra trạng thái hoạt động của API
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    message: 'Hệ thống API Backend N&N Studio đang hoạt động hoàn hảo!',
    timestamp: new Date(),
  });
});

export default router;
