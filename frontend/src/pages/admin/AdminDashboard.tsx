import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Package, ShoppingCart, Users, TrendingUp } from 'lucide-react';
import { formatKip } from '@/lib/format';

const Card = ({ icon: Icon, label, value }: any) => (
  <div className="bg-card border rounded-2xl p-6 shadow-soft">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Icon className="h-5 w-5 text-primary" />
    </div>
    <div className="text-3xl font-bold">{value}</div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({ products: 0, orders: 0, customers: 0, revenue: 0 });

  useEffect(() => {
    (async () => {
      const [p, o, c] = await Promise.all([
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('total'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
      ]);
      const revenue = (o.data || []).reduce((s: number, r: any) => s + Number(r.total || 0), 0);
      setStats({ products: p.count || 0, orders: o.data?.length || 0, customers: c.count || 0, revenue });
    })();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">ພາບລວມ</h1>
      <p className="text-muted-foreground mb-8">ສະຖິຕິລະບົບ</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card icon={Package} label="ສິນຄ້າ" value={stats.products} />
        <Card icon={ShoppingCart} label="ຄຳສັ່ງຊື້" value={stats.orders} />
        <Card icon={Users} label="ລູກຄ້າ" value={stats.customers} />
        <Card icon={TrendingUp} label="ລາຍຮັບ" value={formatKip(stats.revenue)} />
      </div>
    </div>
  );
};
export default AdminDashboard;
