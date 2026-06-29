// Send order notification email via Resend
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ADMIN_EMAIL = 'khampongptn08@gmail.com';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  color?: string | null;
  size?: string | null;
}
interface Payload {
  order_id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note?: string | null;
  total: number;
  items: OrderItem[];
}

const fmt = (n: number) => new Intl.NumberFormat('lo-LA').format(n) + ' ₭';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) throw new Error('RESEND_API_KEY missing');
    const body = (await req.json()) as Payload;

    const itemsHtml = body.items.map(i => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee">${i.name}${i.color ? ` <small>(${i.color})</small>` : ''}${i.size ? ` <small>[${i.size}]</small>` : ''}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${fmt(i.price * i.quantity)}</td>
      </tr>`).join('');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
        <h2 style="color:#b91c1c">🛍️ ຄຳສັ່ງຊື້ໃໝ່ #${body.order_id.slice(0,8)}</h2>
        <p><b>ລູກຄ້າ:</b> ${body.customer_name}<br/>
           <b>ເບີໂທ:</b> ${body.customer_phone}<br/>
           <b>ທີ່ຢູ່:</b> ${body.customer_address}<br/>
           ${body.note ? `<b>ໝາຍເຫດ:</b> ${body.note}` : ''}</p>
        <table style="width:100%;border-collapse:collapse;margin-top:16px">
          <thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">ສິນຄ້າ</th><th style="padding:8px">ຈຳນວນ</th><th style="padding:8px;text-align:right">ລາຄາ</th></tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <h3 style="text-align:right;margin-top:16px">ລວມ: <span style="color:#b91c1c">${fmt(body.total)}</span></h3>
      </div>`;

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        from: 'LaoStyle <onboarding@resend.dev>',
        to: [ADMIN_EMAIL],
        subject: `🛍️ ຄຳສັ່ງຊື້ໃໝ່ຈາກ ${body.customer_name}`,
        html,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      console.error('Resend error', data);
      return new Response(JSON.stringify({ error: data }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: true, id: data.id }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
