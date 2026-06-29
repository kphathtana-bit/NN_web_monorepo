import { Request, Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service.js';

export class ProductController {
  /**
   * Lấy danh sách sản phẩm
   */
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const products = await ProductService.getAll(req.query);
      return res.status(200).json({
        success: true,
        count: products.length,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lấy chi tiết một sản phẩm bằng ID
   */
  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.getById(req.params.id);
      return res.status(200).json({
        success: true,
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tạo mới một sản phẩm (Admin)
   */
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const newProduct = await ProductService.create(req.body);
      return res.status(201).json({
        success: true,
        message: 'Tạo sản phẩm mới thành công!',
        data: newProduct,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật thông tin sản phẩm (Admin)
   */
  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const updatedProduct = await ProductService.update(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: 'Cập nhật thông tin sản phẩm thành công!',
        data: updatedProduct,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xóa sản phẩm khỏi database (Admin)
   */
  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await ProductService.delete(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Đã xóa sản phẩm ra khỏi hệ thống thành công!',
      });
    } catch (error) {
      next(error);
    }
  }
}
