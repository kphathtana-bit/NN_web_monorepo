import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderItemInput {
  product_id?: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface Payload {
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note?: string | null;
  total: number;
  user_id?: string | null;
  items: OrderItemInput[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !serviceKey) throw new Error('Supabase env missing');

    const body = (await req.json()) as Payload;
    const admin = createClient(url, serviceKey);

    const { data: order, error: orderErr } = await admin
      .from('orders')
      .insert({
        customer_name: body.customer_name.trim(),
        customer_phone: body.customer_phone.trim(),
        customer_address: body.customer_address.trim(),
        note: body.note?.trim() || null,
        total: body.total,
        user_id: body.user_id ?? null,
      })
      .select('id')
      .single();

    if (orderErr) throw orderErr;

    const rows = body.items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id ?? null,
      product_name: item.product_name,
      unit_price: item.unit_price,
      quantity: item.quantity,
      selected_color: item.selected_color ?? null,
      selected_size: item.selected_size ?? null,
    }));

    const { error: itemsErr } = await admin.from('order_items').insert(rows);
    if (itemsErr) throw itemsErr;

    return new Response(JSON.stringify({ order_id: order.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
