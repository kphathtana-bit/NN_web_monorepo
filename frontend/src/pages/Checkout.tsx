import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useCart } from '@/contexts/CartContext';
import { supabase } from '@/integrations/supabase/client';
import { createOrder } from '@/lib/createOrder';
import { formatKip } from '@/lib/format';
import { toast } from 'sonner';

const schema = z.object({
  customer_name: z.string().trim().min(1, 'ກະລຸນาໃສ່ຊື່').max(200),
  customer_phone: z.string().trim().min(3, 'ກະລຸນาໃສ່ເບີໂທ').max(30),
  customer_address: z.string().trim().min(1, 'ກະລຸນາໃສ່ທີ່ຢູ່').max(500),
  note: z.string().max(500).optional(),
});

const Checkout = () => {
  const { items, total, clear } = useCart();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ customer_name: '', customer_phone: '', customer_address: '', note: '' });

  useEffect(() => {
    const fetchUserAndProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();
        
        if (profile) {
          setForm(prev => ({
            ...prev,
            customer_name: profile.full_name || prev.customer_name,
            customer_phone: profile.phone || prev.customer_phone,
          }));
        }
      }
    };
    fetchUserAndProfile();
  }, []);

  const grandTotal = total;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) { toast.error('ກະຕ່າວ່າງເປົ່າ'); return; }
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }

    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id ?? null;

    let orderId: string;
    try {
      orderId = await createOrder({
        customer_name: parsed.data.customer_name,
        customer_phone: parsed.data.customer_phone,
        customer_address: parsed.data.customer_address,
        note: parsed.data.note?.trim() || null,
        total: grandTotal,
        user_id: userId,
        items,
      });
    } catch (err) {
      console.error('order create failed:', err);
      toast.error('ບໍ່ສາມາດສ້າງຄຳສັ່ງຊື້ — Admin ຮັນ FIX_BUOC2.sql ໃນ Supabase');
      setLoading(false);
      return;
    }

    const order = { id: orderId };

    // Send notification email (non-blocking)
    supabase.functions.invoke('send-order-email', {
      body: {
        order_id: order.id,
        customer_name: parsed.data.customer_name,
        customer_phone: parsed.data.customer_phone,
        customer_address: parsed.data.customer_address,
        note: parsed.data.note ?? null,
        total: grandTotal,
        items: items.map(i => {
          const [, col, sz] = i.id.split('|');
          return { name: i.name, quantity: i.quantity, price: i.price, color: col || null, size: sz || null };
        }),
      },
    }).catch(e => console.error('email failed', e));

    // Sync to Notion (non-blocking)
    supabase.functions.invoke('sync-to-notion', {
      body: {
        order_id: order.id,
        customer_name: parsed.data.customer_name,
        customer_phone: parsed.data.customer_phone,
        customer_address: parsed.data.customer_address,
        note: parsed.data.note ?? null,
        total: grandTotal,
        items: items.map(i => {
          const [, col, sz] = i.id.split('|');
          return { name: i.name, quantity: i.quantity, price: i.price, color: col || null, size: sz || null };
        }),
      },
    }).then(res => {
      console.log('Notion sync result:', res);
    }).catch(e => console.error('Notion sync failed', e));

    toast.success('ສັ່ງຊື້ສຳເລັດ! ພວກເຮົາຈະຕິດຕໍ່ກັບໄປ.');
    clear();
    nav('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container py-10 flex-1 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">ຊຳລະເງິນ</h1>
        <form onSubmit={submit} className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-bold text-lg">ຂໍ້ມູນຜູ້ຮັບ</h2>
            <div><Label>ຊື່ ແລະ ນາມສະກຸນ *</Label><Input required value={form.customer_name} onChange={e => setForm({...form, customer_name: e.target.value})} /></div>
            <div><Label>ເບີໂທລະສັບ *</Label><Input required value={form.customer_phone} onChange={e => setForm({...form, customer_phone: e.target.value})} /></div>
            <div><Label>ທີ່ຢູ່ຈັດສົ່ງ *</Label><Textarea required value={form.customer_address} onChange={e => setForm({...form, customer_address: e.target.value})} /></div>
            <div><Label>ໝາຍເຫດ</Label><Textarea value={form.note} onChange={e => setForm({...form, note: e.target.value})} /></div>
          </div>
          <div className="bg-card border rounded-2xl p-6 shadow-soft h-fit space-y-3">
            <h2 className="font-bold text-lg mb-2">ສະຫຼຸບຄຳສັ່ງຊື້</h2>
            {items.map(i => (
              <div key={i.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{i.name} × {i.quantity}</span>
                <span>{formatKip(i.price * i.quantity)}</span>
              </div>
            ))}
            <div className="border-t pt-3 flex justify-between text-sm"><span>ຄ່າຈັດສົ່ງ</span><span>ເກັບເງິນປາຍທາງກັບຂົນສົ່ງ</span></div>
            <div className="border-t pt-3 flex justify-between font-bold text-lg"><span>ລວມ</span><span className="text-primary">{formatKip(grandTotal)}</span></div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? 'ກຳລັງດຳເນີນການ...' : 'ຢືນຢັນຄຳສັ່ງຊື້'}</Button>
          </div>
        </form>
      </section>
      <Footer />
    </div>
  );
};
export default Checkout;
