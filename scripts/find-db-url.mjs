#!/usr/bin/env node
import pg from 'pg';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  const rootEnv = join(root, '.env');
  if (existsSync(rootEnv)) {
    for (const line of readFileSync(rootEnv, 'utf8').split('\n')) {
      const m = line.match(/^VITE_SUPABASE_PROJECT_ID=["']?([^"'\s]+)["']?/);
      if (m) return m[1].trim();
    }
  }
  return 'uxlbrtcsqdkwnohapaxj';
}
const PROJECT_REF = process.env.VITE_SUPABASE_PROJECT_ID || loadEnv();

function loadPwd() {
  if (process.env.SUPABASE_DB_PASSWORD) return process.env.SUPABASE_DB_PASSWORD;
  const p = join(root, '.env.local');
  if (!existsSync(p)) return '';
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^SUPABASE_DB_PASSWORD=(.+)$/);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return '';
}
const encoded = encodeURIComponent(loadPwd());
const regions = ['ap-southeast-1','ap-southeast-2','us-east-1','eu-west-1','ap-northeast-1','eu-central-1'];

for (const r of regions) {
  for (const pool of ['aws-0', 'aws-1']) {
    const url = `postgresql://postgres.${PROJECT_REF}:${encoded}@${pool}-${r}.pooler.supabase.com:6543/postgres`;
    try {
      const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 6000 });
      await c.connect();
      const fn = await c.query(`SELECT proname FROM pg_proc WHERE proname = 'create_store_order'`);
      console.log('OK_URL=' + url);
      console.log('create_store_order:', fn.rows.length ? 'YES' : 'NO');
      await c.end();
      process.exit(0);
    } catch (_) {}
  }
}
process.exit(1);
