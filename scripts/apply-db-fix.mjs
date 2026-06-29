#!/usr/bin/env node
/**
 * Áp dụng FIX_CHECKOUT.sql lên Supabase.
 * Cách 1: thêm DATABASE_URL vào .env (mật khẩu DB từ Supabase Dashboard)
 * Cách 2: npx supabase login rồi chạy lại
 * Cách 3: copy FIX_NHANH.sql → Supabase SQL Editor → Run
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
loadDotEnv();
const PROJECT_REF = process.env.VITE_SUPABASE_PROJECT_ID || 'uxlbrtcsqdkwnohapaxj';
const SQL_PATH = join(ROOT, 'database_scripts', 'FIX_CHECKOUT.sql');
const SQL_FAST = join(ROOT, 'database_scripts', 'FIX_NHANH.sql');

function loadDotEnv() {
  const envPath = join(ROOT, '.env');
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function readToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return process.env.SUPABASE_ACCESS_TOKEN;
  for (const p of [
    join(homedir(), '.supabase', 'access-token'),
    join(process.env.APPDATA || '', 'supabase', 'access-token'),
    join(process.env.LOCALAPPDATA || '', 'supabase', 'access-token'),
  ]) {
    if (existsSync(p)) return readFileSync(p, 'utf8').trim();
  }
  return null;
}

async function applyViaPg(dbUrl) {
  const pg = (await import('pg')).default;
  const sql = readFileSync(existsSync(SQL_PATH) ? SQL_PATH : SQL_FAST, 'utf8');
  const client = new pg.Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  await client.query(sql);
  await client.end();
  return true;
}

async function applyViaApi(token) {
  const sql = readFileSync(existsSync(SQL_PATH) ? SQL_PATH : SQL_FAST, 'utf8');
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text}`);
  return true;
}

function printManualHelp() {
  console.error('\n❌ Chưa sửa được database tự động.\n');
  console.error('👉 CÁCH NHANH NHẤT (2 phút):');
  console.error('   1. Mở: https://supabase.com/dashboard/project/' + PROJECT_REF + '/sql/new');
  console.error('   2. Mở file FIX_NHANH.sql trong project → Copy ALL → Paste → Run\n');
  console.error('👉 HOẶC tự động bằng mật khẩu DB:');
  console.error('   1. Supabase → Project Settings → Database → Connection string (URI)');
  console.error('   2. Thêm vào file .env:  DATABASE_URL=postgresql://...');
  console.error('   3. Chạy lại: npm run db:fix\n');
  console.error('👉 HOẶC: npx supabase login → npm run db:fix\n');
}

async function main() {
  loadDotEnv();
  const dbUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

  if (dbUrl && !dbUrl.includes('[YOUR-PASSWORD]')) {
    console.log('Đang kết nối database qua DATABASE_URL...');
    try {
      await applyViaPg(dbUrl);
      console.log('✅ Đã sửa database thành công! Thử đặt hàng lại.\n');
      return;
    } catch (e) {
      console.error('Lỗi DATABASE_URL:', e.message);
    }
  }

  const token = readToken();
  if (token) {
    console.log('Đang áp dụng qua Supabase API...');
    try {
      await applyViaApi(token);
      console.log('✅ Đã sửa database thành công! Thử đặt hàng lại.\n');
      return;
    } catch (e) {
      console.error('Lỗi API:', e.message);
    }
  }

  printManualHelp();
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  printManualHelp();
  process.exit(1);
});
