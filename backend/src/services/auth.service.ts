import bcrypt from 'bcrypt';
import prisma from '../lib/prisma.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { AppError } from '../middlewares/error.middleware.js';

export class AuthService {
  /**
   * Đăng ký tài khoản mới cho người dùng
   */
  static async register(data: any) {
    const { email, password, fullName, phone } = data;

    if (!email || !password) {
      throw new AppError('Email và mật khẩu không được bỏ trống.', 400);
    }

    // 1. Kiểm tra xem email đã tồn tại trong database chưa
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new AppError('Email này đã được sử dụng bởi người dùng khác.', 409);
    }

    // 2. Băm (hash) mật khẩu bằng thư viện bcrypt để bảo vệ mật khẩu
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // 3. Tiến hành tạo user mới trong cơ sở dữ liệu thông qua Prisma Client
    // Lưu ý: User đầu tiên được tạo có thể tự động gán quyền Admin để tiện thử nghiệm, các user sau mặc định là "user"
    const countUsers = await prisma.user.count();
    const role = countUsers === 0 ? 'admin' : 'user';

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        fullName,
        phone,
        role,
      },
    });

    // 4. Tạo cặp Access Token và Refresh Token cho người dùng vừa đăng ký thành công
    const payload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Đăng nhập người dùng bằng email và password
   */
  static async login(data: any) {
    const { email, password } = data;

    if (!email || !password) {
      throw new AppError('Email và mật khẩu không được bỏ trống.', 400);
    }

    // Tự động khởi tạo tài khoản Admin chính chủ nếu là email chính thức
    const targetEmail = "khampongptn08@gmail.com";
    if (email.toLowerCase() === targetEmail) {
      const existingOwner = await prisma.user.findUnique({
        where: { email: targetEmail },
      });
      if (!existingOwner) {
        console.log(`[Auto-Init] Phát hiện đăng nhập chính chủ! Đang tự động tạo tài khoản Admin cho ${targetEmail}...`);
        const defaultHashedPassword = await bcrypt.hash("Kp123456789^_^", 10);
        await prisma.user.create({
          data: {
            email: targetEmail,
            password: defaultHashedPassword,
            fullName: "Khampong PTN (Chính Chủ)",
            role: "admin",
            phone: "+84 35 259 3283",
          }
        });
      }
    }

    // 1. Tìm người dùng bằng email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new AppError('Tài khoản email hoặc mật khẩu không chính xác.', 401);
    }

    // 2. So sánh mật khẩu khách hàng gửi với mật khẩu băm đã lưu trong DB
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      throw new AppError('Tài khoản email hoặc mật khẩu không chính xác.', 401);
    }

    // 3. Tạo Access Token và Refresh Token nếu mật khẩu chính xác
    const payload = { userId: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }

  // Bộ nhớ tạm thời lưu trữ các yêu cầu phê duyệt quyền Admin (trong thực tế có thể lưu vào DB)
  private static adminRequests = new Map<string, { userId: string; email: string }>();

  /**
   * Khách hàng gửi yêu cầu thăng cấp tài khoản lên Admin
   * Sẽ gửi một email ảo/ghi log đến khampongptn08@gmail.com để phê duyệt
   */
  static async requestAdmin(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Người dùng không tồn tại.', 404);
    if (user.role === 'admin') throw new AppError('Tài khoản của bạn đã là Admin rồi.', 400);

    // Tạo token phê duyệt ngẫu nhiên
    const approveToken = Math.random().toString(36).substring(2, 15);
    this.adminRequests.set(approveToken, { userId: user.id, email: user.email });

    // Gửi email giả lập (ghi log ra màn hình và tạo tệp tin inbox tiện click phê duyệt)
    const approveUrl = `http://localhost:5000/api/auth/approve-admin?token=${approveToken}`;
    
    console.log(`\n================================================================`);
    console.log(`✉️ [EMAIL SIMULATOR] Gửi tới: khampongptn08@gmail.com`);
    console.log(`Tiêu đề: Yêu cầu cấp quyền Admin từ tài khoản ${user.email}`);
    console.log(`Xin chào Chủ sở hữu Khampong!`);
    console.log(`Tài khoản ${user.email} đang xin cấp quyền Admin để vào quản trị.`);
    console.log(`Để ĐỒNG Ý thăng chức cho tài khoản này, vui lòng truy cập đường dẫn:`);
    console.log(`👉 ${approveUrl}`);
    console.log(`================================================================\n`);

    // Lưu vào một file text để người dùng dễ dàng bấm vào phê duyệt khi test
    try {
      const fs = await import('fs');
      fs.writeFileSync('admin_approval_inbox.txt', 
        `✉️ [MỘT THƯ MỚI GỬI TỚI khampongptn08@gmail.com]\n` +
        `Tiêu đề: Yêu cầu cấp quyền Admin cho: ${user.email}\n\n` +
        `Để ĐỒNG Ý và xác nhận cho tài khoản này vào trang Admin, hãy truy cập link sau:\n` +
        `${approveUrl}\n\n` +
        `Thời gian yêu cầu: ${new Date().toLocaleString('vi-VN')}`
      );
    } catch (e) {
      // Bỏ qua nếu lỗi hệ thống file
    }

    return {
      message: 'Yêu cầu thăng cấp quyền Admin đã được gửi đi! Vui lòng chờ tài khoản chính chủ khampongptn08@gmail.com xác nhận từ hòm thư của họ.',
    };
  }

  /**
   * Phê duyệt quyền Admin bằng token xác minh
   */
  static async approveAdmin(token: string) {
    const request = this.adminRequests.get(token);
    if (!request) {
      throw new AppError('Mã xác nhận phê duyệt không hợp lệ hoặc đã hết hạn.', 400);
    }

    // Cập nhật vai trò thành admin trong database
    const updatedUser = await prisma.user.update({
      where: { id: request.userId },
      data: { role: 'admin' },
    });

    // Xóa request sau khi xử lý xong
    this.adminRequests.delete(token);

    return `
      <div style="font-family: sans-serif; text-align: center; padding: 50px; background: #fafafa; border-radius: 12px; max-width: 600px; margin: 40px auto; box-shadow: 0 4px 12px rgba(0,0,0,0.05)">
        <h1 style="color: #2a9d8f">Phê duyệt thành công! 🎉</h1>
        <p style="color: #666; font-size: 16px">Tài khoản <strong>${updatedUser.email}</strong> đã được nâng cấp lên làm quản trị viên (Admin) thành công.</p>
        <p style="color: #999; font-size: 14px">Bây giờ người dùng này có thể truy cập đầy đủ các chức năng tại trang Admin.</p>
        <a href="http://localhost:8080/admin" style="display: inline-block; margin-top: 20px; background: #2a9d8f; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold">Quay lại trang Admin</a>
      </div>
    `;
  }

  /**
   * Cấp mới Access Token bằng cách xác thực Refresh Token
   */
  static async refresh(token: string) {
    if (!token) {
      throw new AppError('Refresh token không được bỏ trống.', 400);
    }

    try {
      // 1. Xác thực và giải mã Refresh Token từ client gửi lên
      const decoded = verifyRefreshToken(token);

      // 2. Tìm người dùng trong DB để đảm bảo tài khoản vẫn đang hoạt động tốt
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        throw new AppError('Người dùng không tồn tại hoặc đã bị xóa.', 404);
      }

      // 3. Tạo Access Token mới tinh và gửi lại cho client để tiếp tục gọi API bảo mật
      const payload = { userId: user.id, email: user.email, role: user.role };
      const newAccessToken = generateAccessToken(payload);

      return {
        accessToken: newAccessToken,
      };
    } catch (error) {
      throw new AppError('Refresh token đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.', 401);
    }
  }
}
