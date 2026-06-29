import { Router } from 'express';
import { ProductController } from '../controllers/product.controller.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();

// Route lấy toàn bộ danh sách sản phẩm: GET /api/products
router.get('/', ProductController.getAll);

// Route lấy chi tiết một sản phẩm: GET /api/products/:id
router.get('/:id', ProductController.getById);

// --- Các API bên dưới yêu cầu xác thực Admin ---

// Route tạo sản phẩm mới: POST /api/products
router.post('/', requireAuth, requireAdmin, ProductController.create);

// Route cập nhật thông tin sản phẩm: PUT /api/products/:id
router.put('/:id', requireAuth, requireAdmin, ProductController.update);

// Route xóa sản phẩm: DELETE /api/products/:id
router.delete('/:id', requireAuth, requireAdmin, ProductController.delete);

export default router;
