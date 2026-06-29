import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { formatKip } from '@/lib/format';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { ShoppingBag, ChevronRight, Phone, MapPin, Store, CheckCircle, Package, Truck, XCircle } from 'lucide-react';

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  status: 'pending' | 'shipping' | 'completed' | 'cancelled';
  total: number;
  note: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

const OrderTracking = () => {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      supabase.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle()
        .then(({ data }) => {
          setOrder(data as Order | null);
          setLoading(false);
        });
    }
  }, [id]);

  if (loading) return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="container py-20 text-center text-muted-foreground flex-1">ກຳລັງໂຫລດ... (Đang tải...)</div>
      <Footer />
    </div>
  );

  if (!order) return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="container py-20 text-center flex-1">
        <h2 className="text-2xl font-bold text-red-600 mb-2">ບໍ່ພົບຂໍ້ມູນຄຳສັ່ງຊື້ (Không tìm thấy đơn hàng)</h2>
        <p className="text-muted-foreground mb-6">ກະລຸນາກວດສອບລະຫັດ ຫຼື ລິ້ງຕິດຕາມຄືນໃໝ່ (Vui lòng kiểm tra lại liên kết tracking)</p>
        <Button asChild><Link to="/">ກັບໄປໜ້າຫຼັກ (Về trang chủ)</Link></Button>
      </div>
      <Footer />
    </div>
  );

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Package className="h-6 w-6 text-amber-500" />;
      case 'shipping': return <Truck className="h-6 w-6 text-blue-500" />;
      case 'completed': return <CheckCircle className="h-6 w-6 text-emerald-500" />;
      case 'cancelled': return <XCircle className="h-6 w-6 text-rose-500" />;
    }
  };

  const getStatusText = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'ກຳລັງກຽມເຄື່ອງ (Đang chuẩn bị hàng)';
      case 'shipping': return 'ກຳລັງຈັດສົ່ງ (Đang vận chuyển)';
      case 'completed': return 'ຈັດສົ່ງສຳເລັດ (Giao hàng thành công)';
      case 'cancelled': return 'ຍົກເລີກແລ້ວ (Đã hủy)';
    }
  };

  const getStatusDesc = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'ຮ້ານກຳລັງກະກຽມສິນຄ້າ ແລະ ຫໍ່ເຄື່ອງເພື່ອສົ່ງໃຫ້ບໍລິສັດຂົນສົ່ງ';
      case 'shipping': return 'ພັດສະດຸຖືກມອບໃຫ້ບໍລິສັດຂົນສົ່ງ ແລະ ກຳລັງເດີນທາງໄປຫາທ່ານ';
      case 'completed': return 'ທ່ານໄດ້ຮັບເຄື່ອງຮຽບຮ້ອຍແລ້ວ. ຂອບໃຈຫຼາຍໆທີ່ໃຊ້ບໍລິການ!';
      case 'cancelled': return 'ຄຳສັ່ງຊື້ຖືກຍົກເລີກ. ຕິດຕໍ່ຮ້ານຄ້າຖ້າທ່ານຕ້ອງການຂໍ້ມູນເພີ່ມເຕີມ';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-secondary/5">
      <Header />
      <main className="container py-12 flex-1 max-w-3xl">
        <div className="flex flex-col gap-6">
          {/* Status Header card */}
          <div className="bg-card border rounded-3xl p-6 shadow-soft flex items-start gap-4">
            <div className="p-3 bg-secondary rounded-2xl shrink-0">
              {getStatusIcon(order.status)}
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">ສະຖານະຄຳສັ່ງຊື້ (Trạng thái đơn hàng)</span>
              <h1 className="text-2xl font-bold text-foreground">{getStatusText(order.status)}</h1>
              <p className="text-sm text-muted-foreground">{getStatusDesc(order.status)}</p>
            </div>
          </div>

          {/* Tracking info body */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Box 1: Receiver Details */}
            <div className="bg-card border rounded-3xl p-6 shadow-soft space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2 text-foreground">
                <MapPin className="h-5 w-5 text-primary" /> ຂໍ້ມູນຜູ້ຮັບ (Người nhận)
              </h2>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>
                  <span className="font-semibold text-foreground">ຊື່ຜູ້ຮັບ: </span>
                  {order.customer_name}
                </div>
                <div>
                  <span className="font-semibold text-foreground">ເບີໂທ: </span>
                  {order.customer_phone}
                </div>
                <div>
                  <span className="font-semibold text-foreground">ທີ່ຢູ່ຈັດສົ່ງ: </span>
                  <p className="mt-1 bg-secondary/30 p-2.5 rounded-xl border border-muted text-foreground leading-relaxed text-xs">
                    {order.customer_address}
                  </p>
                </div>
                {order.note && (
                  <div className="mt-2 text-xs italic text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-2 rounded-xl">
                    ໝາຍເຫດ (Ghi chú): "{order.note}"
                  </div>
                )}
              </div>
            </div>

            {/* Box 2: Shop Details */}
            <div className="bg-card border rounded-3xl p-6 shadow-soft space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2 text-foreground">
                <Store className="h-5 w-5 text-primary" /> ຂໍ້ມູນຮ້ານຄ້າ (Cửa hàng)
              </h2>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div>
                  <span className="font-semibold text-foreground">ຊື່ຮ້ານ: </span>
                  N&N_studio
                </div>
                <div>
                  <span className="font-semibold text-foreground">ທີ່ຢູ່: </span>
                  Vientiane, Laos
                </div>
                <div>
                  <span className="font-semibold text-foreground">ເບີຕິດຕໍ່ WhatsApp: </span>
                  <a href="https://wa.me/8562098765432" target="_blank" rel="noreferrer" className="text-primary hover:underline block mt-1 font-bold">
                    +856 20 98765432
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Box 3: Order contents */}
          <div className="bg-card border rounded-3xl p-6 shadow-soft space-y-4">
            <h2 className="font-bold text-lg flex items-center gap-2 text-foreground">
              <ShoppingBag className="h-5 w-5 text-primary" /> ລາຍການສິນຄ້າ (Chi tiết sản phẩm)
            </h2>
            <div className="divide-y border-t border-b">
              {order.order_items?.map((item) => (
                <div key={item.id} className="py-4 flex justify-between items-center gap-4">
                  <div className="space-y-1">
                    <div className="font-semibold text-sm">{item.product_name}</div>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      {item.selected_color && <span>ສີ: {item.selected_color}</span>}
                      {item.selected_size && <span>ຂະໜາດ: {item.selected_size}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-semibold text-sm">{formatKip(item.unit_price)} x{item.quantity}</div>
                    <div className="text-xs text-muted-foreground">ລວມ: {formatKip(item.unit_price * item.quantity)}</div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Total Pricing info */}
            <div className="flex justify-between items-center pt-2">
              <div>
                <span className="text-xs text-muted-foreground">ລະຫັດຄຳສັ່ງຊື້ (Mã đơn hàng)</span>
                <div className="font-mono text-xs font-bold text-foreground mt-0.5">#NN-{order.id.slice(0, 8).toUpperCase()}</div>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground">ຍອດລວມທັງໝົດ (Tổng tiền thanh toán)</span>
                <div className="text-2xl font-extrabold text-red-600">{formatKip(order.total)}</div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OrderTracking;
