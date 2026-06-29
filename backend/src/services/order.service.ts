import prisma from '../lib/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export class OrderService {
  /**
   * Tạo đơn hàng mới từ giỏ hàng (Checkout)
   * Đây là phần bảo mật quan trọng: Lấy giá sản phẩm trực tiếp từ Database thay vì tin tưởng vào giá gửi từ Client!
   */
  static async checkout(data: any, userId?: string) {
    const { customerName, customerPhone, customerAddress, items, note } = data;

    if (!customerName || !customerPhone || !customerAddress) {
      throw new AppError('Tên, Số điện thoại và Địa chỉ giao hàng không được để trống.', 400);
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Giỏ hàng trống. Không thể tiến hành đặt hàng.', 400);
    }

    let calculatedTotal = 0;
    const orderItemsToCreate = [];

    // Duyệt qua từng sản phẩm trong giỏ hàng để kiểm tra và lấy giá DB chuẩn
    for (const item of items) {
      const { productId, quantity, selectedSize, selectedColor } = item;

      if (!productId || !quantity || quantity <= 0) {
        throw new AppError('Dữ liệu sản phẩm giỏ hàng không hợp lệ.', 400);
      }

      // Lấy sản phẩm từ DB
      const dbProduct = await prisma.product.findUnique({
        where: { id: productId },
      });

      if (!dbProduct) {
        throw new AppError(`Không tìm thấy sản phẩm có ID: ${productId}`, 404);
      }

      // Kiểm tra lượng hàng trong kho (nếu có quản lý tồn kho)
      if (dbProduct.stock < quantity) {
        throw new AppError(`Sản phẩm "${dbProduct.name}" không đủ số lượng trong kho (Còn lại: ${dbProduct.stock}).`, 400);
      }

      // Tính tổng giá dựa trên giá gốc trong database của server
      const itemTotal = dbProduct.price * quantity;
      calculatedTotal += itemTotal;

      // Chuẩn bị dữ liệu để lưu chi tiết đơn hàng
      orderItemsToCreate.push({
        productId: dbProduct.id,
        productName: dbProduct.name,
        unitPrice: dbProduct.price,
        quantity: quantity,
        selectedSize: selectedSize || null,
        selectedColor: selectedColor || null,
      });

      // Trừ đi số lượng tồn kho của sản phẩm
      await prisma.product.update({
        where: { id: dbProduct.id },
        data: { stock: dbProduct.stock - quantity },
      });
    }

    // Tiến hành giao dịch tạo Đơn hàng (Order) và Chi tiết đơn hàng (OrderItem) trong database
    const createdOrder = await prisma.order.create({
      data: {
        userId: userId || null, // Có thể đặt hàng không cần tài khoản
        customerName,
        customerPhone,
        customerAddress,
        total: calculatedTotal,
        note,
        status: 'pending', // Trạng thái mặc định ban đầu là Chờ duyệt
        items: {
          create: orderItemsToCreate,
        },
      },
      include: {
        items: true,
      },
    });

    return createdOrder;
  }

  /**
   * Lấy danh sách tất cả đơn hàng (cho Admin) hoặc đơn hàng của User cụ thể
   */
  static async getAll(userId?: string) {
    const whereClause: any = {};
    if (userId) {
      whereClause.userId = userId;
    }

    return await prisma.order.findMany({
      where: whereClause,
      include: {
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Lấy chi tiết đơn hàng bằng ID
   */
  static async getById(id: string, userId?: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new AppError(`Không tìm thấy đơn hàng có mã ID: ${id}`, 404);
    }

    // Nếu không phải admin và truyền userId, chỉ cho xem đơn hàng của chính mình
    if (userId && order.userId !== userId) {
      throw new AppError('Bạn không có quyền truy cập thông tin đơn hàng này.', 403);
    }

    return order;
  }

  /**
   * Cập nhật trạng thái đơn hàng (chỉ dành cho Admin)
   */
  static async updateStatus(id: string, status: string) {
    // Kiểm tra tính hợp lệ của trạng thái đơn hàng
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw new AppError(`Trạng thái đơn hàng không hợp lệ: ${status}. Chỉ chấp nhận: ${validStatuses.join(', ')}`, 400);
    }

    // Lấy thông tin đơn hàng cũ
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new AppError(`Không tìm thấy đơn hàng để cập nhật trạng thái có mã ID: ${id}`, 404);
    }

    // Nếu đơn hàng bị hủy bỏ (cancelled), chúng ta cần hoàn trả tồn kho sản phẩm!
    if (status === 'cancelled' && order.status !== 'cancelled') {
      for (const item of order.items) {
        if (item.productId) {
          await prisma.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    // Cập nhật trạng thái mới trong DB
    return await prisma.order.update({
      where: { id },
      data: { status },
      include: { items: true },
    });
  }
}
