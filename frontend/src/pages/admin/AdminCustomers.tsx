import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const AdminCustomers = () => {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    supabase.from('orders').select('customer_name, customer_phone, customer_address, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => setRows(data || []));
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">ຂໍ້ມູນລູກຄ້າ</h1>
      <p className="text-muted-foreground mb-8">ລາຍຊື່ລູກຄ້າທີ່ໄດ້ສັ່ງຊື້</p>
      <div className="bg-card border rounded-2xl overflow-hidden shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr><th className="p-4">ຊື່</th><th className="p-4">ເບີໂທ</th><th className="p-4">ທີ່ຢູ່</th><th className="p-4">ວັນທີ</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                <td className="p-4 font-medium">{r.customer_name}</td>
                <td className="p-4">{r.customer_phone}</td>
                <td className="p-4 text-muted-foreground">{r.customer_address}</td>
                <td className="p-4 text-muted-foreground">{new Date(r.created_at).toLocaleDateString('lo-LA')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default AdminCustomers;
