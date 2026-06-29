import { supabase } from '@/integrations/supabase/client';

export type CartLineItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type CreateOrderInput = {
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note: string | null;
  total: number;
  user_id: string | null;
  items: CartLineItem[];
};

function toItemPayload(items: CartLineItem[]) {
  return items.map((i) => {
    const [pid, col, sz] = i.id.split('|');
    return {
      product_id: /^[0-9a-f-]{36}$/i.test(pid) ? pid : null,
      product_name: i.name,
      unit_price: i.price,
      quantity: i.quantity,
      selected_color: col || null,
      selected_size: sz || null,
    };
  });
}

/** Tạo đơn qua RPC (SECURITY DEFINER) — hoạt động sau khi chạy FIX_CHECKOUT.sql */
async function createViaRpc(input: CreateOrderInput): Promise<string | null> {
  const { data, error } = await supabase.rpc('create_store_order', {
    p_customer_name: input.customer_name,
    p_customer_phone: input.customer_phone,
    p_customer_address: input.customer_address,
    p_note: input.note,
    p_total: input.total,
    p_user_id: input.user_id,
    p_items: toItemPayload(input.items),
  });

  if (error) {
    // RPC chưa tồn tại trên DB
    if (error.code === 'PGRST202' || error.message?.includes('create_store_order')) return null;
    throw error;
  }
  return typeof data === 'string' ? data : null;
}

/** Tạo đơn qua Edge Function (service role) — cần deploy create-order */
async function createViaEdgeFunction(input: CreateOrderInput): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke('create-order', {
    body: {
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      customer_address: input.customer_address,
      note: input.note,
      total: input.total,
      user_id: input.user_id,
      items: toItemPayload(input.items),
    },
  });

  if (error) return null;
  const payload = data as { order_id?: string; error?: string } | null;
  if (payload?.error) throw new Error(payload.error);
  return payload?.order_id ?? null;
}

/** Fallback: insert trực tiếp (cần RLS policy đúng) */
async function createViaDirectInsert(input: CreateOrderInput): Promise<string> {
  const orderPayload = {
    customer_name: input.customer_name,
    customer_phone: input.customer_phone,
    customer_address: input.customer_address,
    note: input.note,
    total: input.total,
    user_id: input.user_id,
  };

  let orderResult = await supabase.from('orders').insert(orderPayload).select('id').single();

  if (orderResult.error && input.user_id && orderResult.error.code === '42501') {
    orderResult = await supabase
      .from('orders')
      .insert({ ...orderPayload, user_id: null })
      .select('id')
      .single();
  }

  if (orderResult.error) throw orderResult.error;

  const { error: itemsErr } = await supabase.from('order_items').insert(
    toItemPayload(input.items).map((row) => ({
      order_id: orderResult.data.id,
      ...row,
    }))
  );
  if (itemsErr) throw itemsErr;

  return orderResult.data.id;
}

export async function createOrder(input: CreateOrderInput): Promise<string> {
  const rpcId = await createViaRpc(input);
  if (rpcId) return rpcId;

  const edgeId = await createViaEdgeFunction(input);
  if (edgeId) return edgeId;

  return createViaDirectInsert(input);
}
