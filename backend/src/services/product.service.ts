import prisma from '../lib/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export class ProductService {
  /**
   * Lấy danh sách sản phẩm (có lọc theo category, featured và tìm kiếm)
   */
  static async getAll(query: any) {
    const { category, featured, search } = query;
    const whereClause: any = {};

    // Lọc theo danh mục
    if (category) {
      whereClause.category = category;
    }

    // Lọc theo sản phẩm nổi bật
    if (featured !== undefined) {
      whereClause.featured = featured === 'true';
    }

    // Tìm kiếm tương đối theo tên hoặc mô tả sản phẩm
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    return await prisma.product.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Lấy chi tiết một sản phẩm bằng ID
   */
  static async getById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new AppError(`Không tìm thấy sản phẩm nào có mã ID: ${id}`, 404);
    }

    return product;
  }

  /**
   * Thêm sản phẩm mới (chỉ Admin)
   */
  static async create(data: any) {
    const { name, description, price, stock, category, imageUrl, featured } = data;

    if (!name || price === undefined) {
      throw new AppError('Tên sản phẩm và giá tiền không được để trống.', 400);
    }

    return await prisma.product.create({
      data: {
        name,
        description,
        price: parseFloat(price),
        stock: parseInt(stock) || 0,
        category,
        imageUrl,
        featured: featured === true || featured === 'true',
      },
    });
  }

  /**
   * Cập nhật thông tin sản phẩm (chỉ Admin)
   */
  static async update(id: string, data: any) {
    await this.getById(id); // Kiểm tra tồn tại trước khi cập nhật

    const { name, description, price, stock, category, imageUrl, featured } = data;

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (category !== undefined) updateData.category = category;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (featured !== undefined) updateData.featured = featured === true || featured === 'true';

    return await prisma.product.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Xóa sản phẩm ra khỏi danh sách (chỉ Admin)
   */
  static async delete(id: string) {
    await this.getById(id); // Kiểm tra tồn tại trước khi xóa

    return await prisma.product.delete({
      where: { id },
    });
  }
}
