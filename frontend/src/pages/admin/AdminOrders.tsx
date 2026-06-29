import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatKip } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit, Download, X, Printer, Search } from 'lucide-react';
import { toast } from 'sonner';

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

const AdminOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = () => {
    supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false })
      .then(({ data }) => setOrders((data as Order[]) || []));
  };

  const getStatusLabel = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'ກຳລັງດຳເນີນການ (Chờ duyệt)';
      case 'shipping': return 'ກຳລັງຈັດສົ່ງ (Đang giao)';
      case 'completed': return 'ສຳເລັດແລ້ວ (Hoàn thành)';
      case 'cancelled': return 'ຍົກເລີກແລ້ວ (Đã hủy)';
    }
  };

  // Xuất báo cáo tài chính trực tiếp thành file Excel (.xls) được định dạng đẹp mắt
  const exportToExcel = () => {
    if (orders.length === 0) {
      toast.error('ບໍ່ມີຂໍ້ມູນທີ່ຈະສົ່ງອອກ');
      return;
    }

    const headers = [
      'ລະຫັດຄຳສັ່ງຊື້ (Mã đơn)',
      'ວັນທີສັ່ງຊື້ (Ngày đặt)',
      'ຊື່ລູກຄ້າ (Khách hàng)',
      'ເບີໂທ (Số điện thoại)',
      'ທີ່ຢູ່ຈັດສົ່ງ (Địa chỉ)',
      'ລາຍການສິນຄ້າ (Chi tiết sản phẩm)',
      'ໝາຍເຫດ (Ghi chú)',
      'ສະຖານະ (Trạng thái)',
      'ຍອດລວມ (Tổng tiền - LAK)'
    ];

    let tableRows = '';
    orders.forEach(o => {
      const itemsStr = o.order_items?.map((it: OrderItem) => {
        const colorSize = [it.selected_color, it.selected_size].filter(Boolean).join('/');
        return `${it.product_name}${colorSize ? ` (${colorSize})` : ''} x${it.quantity}`;
      }).join('; ') || '';

      const statusLabel = getStatusLabel(o.status);
      const dateStr = new Date(o.created_at).toLocaleString('lo-LA');
      
      // Lọc bỏ ghi chú nháp/rác
      const cleanNote = o.note && o.note !== 'ຫສຫສຫຍສໄາ' ? o.note : '';

      tableRows += `
        <tr>
          <td style="font-family: monospace; font-weight: bold; border: 1px solid #dddddd; padding: 8px;">#NN-${o.id.slice(0, 8).toUpperCase()}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${dateStr}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${o.customer_name}</td>
          <td style="mso-number-format:'@'; border: 1px solid #dddddd; padding: 8px;">${o.customer_phone}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${o.customer_address.replace(/\n/g, ' ')}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${itemsStr}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${cleanNote}</td>
          <td style="border: 1px solid #dddddd; padding: 8px;">${statusLabel}</td>
          <td style="mso-number-format:'#\\,\\#\\#0'; border: 1px solid #dddddd; padding: 8px;" align="right">${o.total}</td>
        </tr>
      `;
    });

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-excel:office:office" xmlns:x="urn:schemas-microsoft-excel:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
        <style>
          table { border-collapse: collapse; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 13px; }
          th { background-color: #e11d48; color: #ffffff; font-weight: bold; border: 1px solid #bbbbbb; padding: 10px; text-align: left; }
          td { border: 1px solid #dddddd; padding: 8px; vertical-align: top; }
          tr:nth-child(even) { background-color: #f9f9f9; }
        </style>
      </head>
      <body>
        <h2>BÁO CÁO TÀI CHÍNH ĐƠN HÀNG N&N_STUDIO</h2>
        <table>
          <thead>
            <tr>
              ${headers.map(h => `<th>${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `orders_financial_report_${new Date().toISOString().split('T')[0]}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('ສົ່ງອອກໄຟລ໌ Excel ສຳເລັດ!');
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSaveLoading(true);

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          customer_name: editingOrder.customer_name,
          customer_phone: editingOrder.customer_phone,
          customer_address: editingOrder.customer_address,
          note: editingOrder.note,
          total: Number(editingOrder.total),
          status: editingOrder.status
        })
        .eq('id', editingOrder.id);

      if (error) throw error;

      // Sync changes to Notion (non-blocking)
      supabase.functions.invoke('sync-to-notion', {
        body: {
          order_id: editingOrder.id,
          customer_name: editingOrder.customer_name,
          customer_phone: editingOrder.customer_phone,
          customer_address: editingOrder.customer_address,
          note: editingOrder.note ?? null,
          total: Number(editingOrder.total),
          status: editingOrder.status,
          items: editingOrder.order_items?.map((i: OrderItem) => ({
            name: i.product_name,
            quantity: i.quantity,
            price: i.unit_price,
            color: i.selected_color || null,
            size: i.selected_size || null
          })) || []
        }
      }).catch(e => console.error('Notion sync failed', e));

      toast.success('ອັບເດດຄຳສັ່ງຊື້ສຳເລັດ!');
      setEditingOrder(null);
      fetchOrders();
    } catch (err) {
      console.error(err);
      toast.error('ເກີດຂໍ́ຜິດພາດໃນການອັບເດດ');
    } finally {
      setSaveLoading(false);
    }
  };

  // Hàm in phiếu vận đơn (giống hệt Shopee/Ninja Van bằng tiếng Lào)
  const handlePrint = (order: Order) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('ກະລຸນາອະນຸຍາດໃຫ້ເປີດ pop-up ເພື່ອພິມໃບບິນ');
      return;
    }

    const itemsHtml = order.order_items?.map((item, index) => `
      <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed #ccc; padding: 6px 0; font-size: 13px;">
        <span>${index + 1}. ${item.product_name} ${item.selected_color ? `(${item.selected_color})` : ''} ${item.selected_size ? `[${item.selected_size}]` : ''} <span style="font-weight: normal; color: #555;">(${formatKip(item.unit_price)})</span></span>
        <span style="font-weight: bold;">SL: ${item.quantity}</span>
      </div>
    `).join('') || '<p>ບໍ່ມີລາຍການສິນຄ້າ</p>';

    const orderCode = `NN-${order.id.slice(0, 8).toUpperCase()}`;
    const barcodeUrl = `https://barcode.tec-it.com/barcode.ashx?data=${orderCode}&code=Code128`;
    const trackingUrl = `${window.location.origin}${import.meta.env.BASE_URL}order-tracking/${order.id}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(trackingUrl)}`;

    // Lọc bỏ ghi chú rác "ຫສຫສຫຍສໄາ"
    const cleanNote = order.note && order.note.trim() !== '' && order.note !== 'ຫສຫສຫຍສໄາ' ? order.note : null;

    printWindow.document.write(`
      <html>
        <head>
          <title>ໃບຈັດສົ່ງສິນຄ້າ - ${orderCode}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;700&family=Inter:wght@400;600;700&display=swap');
            body { font-family: 'Noto Sans Lao', 'Inter', sans-serif; margin: 0; padding: 20px; color: #000; display: flex; justify-content: center; }
            .container { width: 420px; border: 2px solid #000; padding: 15px; box-sizing: border-box; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px; }
            .logo-area { display: flex; flex-direction: column; }
            .logo { font-size: 26px; font-weight: bold; color: #e11d48; margin: 0; }
            .sub-logo { font-size: 14px; font-weight: bold; color: #000; margin: 4px 0 0 0; }
            .barcode-container { text-align: center; }
            .barcode { height: 45px; max-width: 180px; }
            .info-section { display: flex; border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px; font-size: 12px; }
            .info-box { width: 50%; padding-right: 10px; box-sizing: border-box; }
            .info-box:last-child { padding-right: 0; padding-left: 10px; border-left: 2px dashed #000; }
            .title { font-weight: 700; text-transform: uppercase; margin-bottom: 6px; font-size: 12px; }
            .content-section { border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px; min-height: 120px; }
            .footer-section { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
            .price-box { font-size: 20px; font-weight: bold; color: #000; margin-top: 4px; }
            .qr-box { text-align: center; font-size: 10px; font-weight: 600; }
            .qr-box img { width: 85px; height: 85px; margin-bottom: 4px; }
            .signature { border: 1.5px solid #000; height: 70px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 11px; color: #333; margin-top: 12px; font-weight: 600; text-align: center; }
            @media print {
              body { padding: 0; }
              .container { border: 2px solid #000; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo-area">
                <span class="logo">N&N_studio</span>
                <span class="sub-logo">Clothing Brand</span>
              </div>
              <div class="barcode-container">
                <img class="barcode" src="${barcodeUrl}" alt="barcode" />
                <div style="font-size: 10px; font-weight: bold; margin-top: 4px;">ລະຫັດເຄື່ອງ: ${orderCode}</div>
              </div>
            </div>
            
            <div class="info-section">
              <div class="info-box">
                <div class="title">ຈາກ (ຜູ້ສົ່ງ)</div>
                <div style="font-weight: bold;">N&N_studio Store</div>
                <div>Vientiane, Laos</div>
                <div style="margin-top: 4px;">ເບີໂທ: 8562098765432</div>
              </div>
              <div class="info-box">
                <div class="title">ເຖິງ (ຜູ້ຮັບ)</div>
                <div style="font-weight: bold;">${order.customer_name}</div>
                <div>ເບີໂທ: ${order.customer_phone}</div>
                <div style="margin-top: 2px; line-height: 1.3;">ທີ່ຢູ່: ${order.customer_address}</div>
              </div>
            </div>

            <div class="content-section">
              <div class="title">ລາຍການສິນຄ້າ (ຈຳນວນລວມ: ${order.order_items?.reduce((a, b) => a + b.quantity, 0) || 0})</div>
              ${itemsHtml}
              ${cleanNote ? `<div style="font-size: 11px; margin-top: 10px; font-style: italic; color: #444;">ໝາຍເຫດ: ${cleanNote}</div>` : ''}
            </div>

            <div class="footer-section">
              <div>
                <div class="title" style="margin-bottom: 2px;">ເກັບເງິນປາຍທາງ (COD):</div>
                <div class="price-box">${formatKip(order.total)}</div>
                <div style="font-size: 11px; color: #333; margin-top: 6px; font-weight: bold;">ນ້ຳໜັກ: ..................... kg</div>
              </div>
              <div class="qr-box">
                <img src="${qrUrl}" alt="QR Code Link" />
                <div>ສະແກນກວດສອບຂໍ້ມູນ</div>
              </div>
            </div>
            
            <div class="signature">
              <span>ລາຍເຊັນຜູ້ຮັບ</span>
              <span style="font-weight: normal; font-size: 9px; margin-top: 4px; color: #555;">(ຢືນຢັນວ່າໄດ້ຮັບສິນຄ້າຄົບຖ້ວນ ແລະ ສົມບູນ)</span>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 800);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getStatusBadgeClass = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'shipping': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'cancelled': return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  const filtered = orders.filter(o => {
    const q = search.toLowerCase();
    const matchesCode = `#nn-${o.id.slice(0, 8).toLowerCase()}`.includes(q) || o.id.slice(0, 8).toLowerCase().includes(q);
    const matchesName = (o.customer_name || '').toLowerCase().includes(q);
    const matchesPhone = (o.customer_phone || '').toLowerCase().includes(q);
    const matchesSearch = matchesCode || matchesName || matchesPhone;
    
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">ຈັດການຄຳສັ່ງຊື້ (Quản lý đơn hàng)</h1>
          <p className="text-muted-foreground">{filtered.length} / {orders.length} ລາຍການ</p>
        </div>
        <Button onClick={exportToExcel} variant="outline" className="flex items-center gap-1.5 shrink-0 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 border-emerald-200">
          <Download className="h-4 w-4" /> ສົ່ງອອກ Excel
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="ຄົ້ນຫາຊື່, ເບີໂທ ຫຼື ລະຫັດ..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-60">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full h-10 rounded-xl bg-card">
              <SelectValue placeholder="ກອງສະຖານະ (Lọc trạng thái)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ທັງໝົດ (Tất cả trạng thái)</SelectItem>
              <SelectItem value="pending">ກຳລັງດຳເນີນການ (Chờ duyệt)</SelectItem>
              <SelectItem value="shipping">ກຳລັງຈັດສົ່ງ (Đang giao)</SelectItem>
              <SelectItem value="completed">ສຳເລັດແລ້ວ (Đã hoàn thành)</SelectItem>
              <SelectItem value="cancelled">ຍົກເລີກແລ້ວ (Đã hủy)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-card border rounded-2xl overflow-x-auto shadow-soft">
        <table className="w-full text-sm min-w-[800px]">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="p-4 w-28">...</th>
              <th className="p-4">ລູກຄ້າ (Khách hàng)</th>
              <th className="p-4">ເບີໂທ (SĐT)</th>
              <th className="p-4">ສະຖານະ (Trạng thái)</th>
              <th className="p-4">ຍອດລວມ (Tổng tiền)</th>
              <th className="p-4">...</th>
              <th className="p-4 text-right">#</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(o => (
              <tr key={o.id} className="border-t hover:bg-muted/30 transition-smooth">
                <td className="p-4 font-mono font-bold">#nn-{o.id.slice(0, 8).toUpperCase()}</td>
                <td className="p-4">
                  <div className="font-semibold">{o.customer_name}</div>
                  <div className="text-xs text-muted-foreground line-clamp-1">{o.customer_address}</div>
                </td>
                <td className="p-4">{o.customer_phone}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClass(o.status)}`}>
                    {getStatusLabel(o.status)}
                  </span>
                </td>
                <td className="p-4 font-semibold text-primary">{formatKip(o.total)}</td>
                <td className="p-4 text-muted-foreground text-xs">
                  {new Date(o.created_at).toLocaleDateString('lo-LA', { year: 'numeric', month: 'short', day: 'numeric' })}
                </td>
                <td className="p-4 text-right space-x-1.5">
                  <Button size="icon" variant="ghost" onClick={() => handlePrint(o)} className="hover:bg-primary/10 hover:text-primary rounded-full" title="In phiếu vận đơn">
                    <Printer className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setEditingOrder(o)} className="hover:bg-secondary/80 rounded-full" title="Chỉnh sửa đơn hàng">
                    <Edit className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">ບໍ່ມີຂໍ້ມູນຄຳສັ່ງຊື້</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card border rounded-2xl w-full max-w-lg shadow-elevated overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold">ແກ້ໄຂຄຳສັ່ງຊື້ (Chỉnh sửa đơn hàng)</h2>
              <Button size="icon" variant="ghost" onClick={() => setEditingOrder(null)} className="rounded-full"><X className="h-4 w-4" /></Button>
            </div>
            <form onSubmit={handleSaveOrder} className="p-5 space-y-4">
              <div>
                <Label>ຊື່ລູກຄ້າ (Tên khách hàng)</Label>
                <Input value={editingOrder.customer_name} onChange={e => setEditingOrder({...editingOrder, customer_name: e.target.value})} required />
              </div>
              <div>
                <Label>ເບີໂທ (Số điện thoại)</Label>
                <Input value={editingOrder.customer_phone} onChange={e => setEditingOrder({...editingOrder, customer_phone: e.target.value})} required />
              </div>
              <div>
                <Label>ທີ່ຢູ່ຈັດສົ່ງ (Địa chỉ nhận hàng)</Label>
                <Textarea value={editingOrder.customer_address} onChange={e => setEditingOrder({...editingOrder, customer_address: e.target.value})} required />
              </div>
              <div>
                <Label>ໝາຍເຫດ (Ghi chú)</Label>
                <Textarea value={editingOrder.note || ''} onChange={e => setEditingOrder({...editingOrder, note: e.target.value || null})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>ຍອດລວມ (Tổng tiền - ₭)</Label>
                  <Input type="number" value={editingOrder.total} onChange={e => setEditingOrder({...editingOrder, total: Number(e.target.value)})} required />
                </div>
                <div>
                  <Label className="mb-1.5 block">ສະຖານະ (Trạng thái)</Label>
                  <select 
                    value={editingOrder.status} 
                    onChange={e => setEditingOrder({...editingOrder, status: e.target.value as any})}
                    className="w-full h-10 px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer"
                  >
                    <option value="pending">ກຳລັງດຳເນີນການ (Chờ duyệt)</option>
                    <option value="shipping">ກຳລັງຈັດສົ່ງ (Đang giao)</option>
                    <option value="completed">ສຳເລັດແລ້ວ (Đã giao)</option>
                    <option value="cancelled">ຍົກເລີກແລ́ວ (Đã hủy)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditingOrder(null)}>ຍົກເລີກ (Hủy)</Button>
                <Button type="submit" disabled={saveLoading}>{saveLoading ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກ (Lưu)'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;