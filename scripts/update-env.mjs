import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const rootEnvPath = '.env';
const serverEnvPath = join('server', '.env');

function updateEnv(projectRef, anonKey, dbPassword) {
  if (!projectRef || !anonKey || !dbPassword) {
    console.error("❌ Usage: node scripts/update-env.mjs <PROJECT_REF> <ANON_KEY> <DB_PASSWORD>");
    process.exit(1);
  }

  const cleanPassword = encodeURIComponent(dbPassword);

  // Update root .env
  try {
    let rootEnvContent = `VITE_SUPABASE_PROJECT_ID="${projectRef}"\n`;
    rootEnvContent += `VITE_SUPABASE_URL="https://${projectRef}.supabase.co"\n`;
    rootEnvContent += `VITE_SUPABASE_PUBLISHABLE_KEY="${anonKey}"\n`;
    writeFileSync(rootEnvPath, rootEnvContent, 'utf8');
    console.log("✅ Updated root .env successfully!");
  } catch (err) {
    console.error("❌ Failed to update root .env:", err.message);
  }

  // Update server .env
  try {
    let serverEnvContent = `# Kết nối Cơ sở dữ liệu Supabase PostgreSQL\n`;
    serverEnvContent += `DATABASE_URL="postgresql://postgres.${projectRef}:${cleanPassword}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres"\n\n`;
    serverEnvContent += `# Cổng chạy ứng dụng Backend Express\n`;
    serverEnvContent += `PORT=5000\n\n`;
    serverEnvContent += `# Khóa bí mật cho JWT Tokens (đăng nhập & làm mới)\n`;
    serverEnvContent += `JWT_ACCESS_SECRET="nn_studio_access_secret_key_2026_super_secure_98765"\n`;
    serverEnvContent += `JWT_REFRESH_SECRET="nn_studio_refresh_secret_key_2026_super_secure_54321"\n`;
    
    writeFileSync(serverEnvPath, serverEnvContent, 'utf8');
    console.log("✅ Updated server .env successfully!");
  } catch (err) {
    console.error("❌ Failed to update server .env:", err.message);
  }

  console.log("\n🚀 Configuration updated! Please do the following next:");
  console.log("1. Run database migration to setup your new Supabase database tables:");
  console.log(`   npx prisma db push --schema=server/prisma/schema.prisma`);
  console.log("2. Seed the products data:");
  console.log(`   npm --prefix server run db:seed`);
}

const [,, ref, key, pwd] = process.argv;
updateEnv(ref, key, pwd);
