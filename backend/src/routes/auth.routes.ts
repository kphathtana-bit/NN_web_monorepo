import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';

const router = Router();

import { requireAuth } from '../middlewares/auth.middleware.js';

// Route Đăng ký tài khoản: POST /api/auth/register
router.post('/register', AuthController.register);

// Route Đăng nhập tài khoản: POST /api/auth/login
router.post('/login', AuthController.login);

// Route Làm mới Access Token: POST /api/auth/refresh
router.post('/refresh', AuthController.refresh);

// Route xin cấp quyền Admin: POST /api/auth/request-admin (yêu cầu đăng nhập)
router.post('/request-admin', requireAuth, AuthController.requestAdmin);

// Route phê duyệt Admin chính chủ nhấp vào link: GET /api/auth/approve-admin
router.get('/approve-admin', AuthController.approveAdmin);

export default router;
