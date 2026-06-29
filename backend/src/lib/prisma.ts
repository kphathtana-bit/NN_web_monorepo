import { PrismaClient } from '@prisma/client';

// Tạo một instance PrismaClient duy nhất cho toàn hệ thống
// Điều này ngăn chặn việc mở quá nhiều kết nối đến Supabase cùng lúc gây tràn cổng (connection pool exhaustion).
const prisma = new PrismaClient();

export default prisma;
