#!/usr/bin/env node
import pg from 'pg';

const PROJECT_REF = 'uxlbrtcsqdkwnohapaxj';
const encoded = encodeURIComponent(process.env.SUPABASE_DB_PASSWORD || '');
const url = `postgresql://postgres.${PROJECT_REF}:${encoded}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
const r = await client.query(`SELECT public.create_store_order(
  'Test', '0352593283', 'xam nua', null, 32000, null,
  '[{"product_name":"item","unit_price":2000,"quantity":1}]'::jsonb
) as id`);
console.log('Order created:', r.rows[0].id);
await client.end();
