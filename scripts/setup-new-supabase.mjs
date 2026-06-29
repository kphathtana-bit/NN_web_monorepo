#!/usr/bin/env node
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
import { existsSync } from 'fs';
const rootEnv = join(ROOT, '.env');
let projectRefId = 'uavwoyvssynvsezgrdoh';
if (existsSync(rootEnv)) {
  const m = readFileSync(rootEnv, 'utf8').match(/^VITE_SUPABASE_PROJECT_ID=["']?([^"'\s]+)["']?/m);
  if (m) projectRefId = m[1].trim();
}
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || projectRefId;

let DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD || '';
if (!DB_PASSWORD) {
  const serverEnv = join(ROOT, 'server', '.env');
  if (existsSync(serverEnv)) {
    const m = readFileSync(serverEnv, 'utf8').match(/DATABASE_URL="postgresql:\/\/postgres\.[^:]+:([^@]+)@/m);
    if (m) DB_PASSWORD = decodeURIComponent(m[1].trim());
  }
}
const encoded = encodeURIComponent(DB_PASSWORD);

const regions = [
  'ap-southeast-1', 'ap-southeast-2', 'ap-northeast-1', 'ap-northeast-2',
  'us-east-1', 'us-west-1', 'eu-west-1', 'eu-west-2', 'eu-central-1',
  'sa-east-1', 'ca-central-1',
];

const urls = [];
for (const r of regions) {
  urls.push(`postgresql://postgres.${PROJECT_REF}:${encoded}@aws-0-${r}.pooler.supabase.com:6543/postgres`);
  urls.push(`postgresql://postgres.${PROJECT_REF}:${encoded}@aws-1-${r}.pooler.supabase.com:6543/postgres`);
}
urls.push(`postgresql://postgres:${encoded}@db.${PROJECT_REF}.supabase.co:5432/postgres`);
urls.push(`postgresql://postgres:${encoded}@db.${PROJECT_REF}.supabase.co:6543/postgres`);

async function run() {
  if (!DB_PASSWORD) throw new Error('Set SUPABASE_DB_PASSWORD');

  const pg = (await import('pg')).default;
  const migDir = join(ROOT, 'supabase', 'migrations');
  const files = readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
  let sql = files.map((f) => readFileSync(join(migDir, f), 'utf8')).join('\n\n');
  sql += '\n\n' + readFileSync(join(ROOT, 'database_scripts', 'FIX_BUOC2.sql'), 'utf8');

  let client;
  let lastErr;
  for (const url of urls) {
    try {
      const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
      await c.connect();
      client = c;
      console.log('Connected OK');
      break;
    } catch (e) {
      lastErr = e;
    }
  }
  if (!client) throw lastErr || new Error('Cannot connect to database');

  await client.query(sql);
  await client.end();
  console.log('Database setup complete');
}

run().catch((e) => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
