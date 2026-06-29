import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { formatKip } from '@/lib/format';

const Cart = () => {
  const { items, remove, setQty, total } = useCart();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container py-10 flex-1">
        <h1 className="text-4xl font-bold mb-8">ກະຕ່າສິນຄ້າ</h1>
        {items.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground mb-4">ກະຕ່າວ່າງເປົ່າ</p>
            <Button asChild><Link to="/products">ໄປຊື້ສິນຄ້າ</Link></Button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-3">
              {items.map(i => (
                <div key={i.id} className="flex gap-4 p-4 bg-card border rounded-2xl shadow-soft">
                  {i.image_url && <img src={i.image_url} className="h-24 w-24 rounded-xl object-cover" alt={i.name} />}
                  <div className="flex-1">
                    <div className="font-semibold">{i.name}</div>
                    <div className="text-primary font-bold mt-1">{formatKip(i.price)}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setQty(i.id, i.quantity - 1)}><Minus className="h-3 w-3" /></Button>
                      <span className="w-8 text-center font-medium">{i.quantity}</span>
                      <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setQty(i.id, i.quantity + 1)}><Plus className="h-3 w-3" /></Button>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              ))}
            </div>
            <div className="bg-card border rounded-2xl p-6 shadow-soft h-fit space-y-4">
              <h2 className="font-bold text-lg">ສະຫຼຸບຄຳສັ່ງຊື້</h2>
              <div className="flex justify-between text-muted-foreground"><span>ຍອດລວມຍ່ອຍ</span><span>{formatKip(total)}</span></div>
              <div className="flex justify-between text-muted-foreground"><span>ຄ່າຈັດສົ່ງ (ເກັບເງິນປາຍທາງ)</span><span>{total >= 500000 ? 'ຟຣີ (Miễn phí)' : formatKip(30000)}</span></div>
              <div className="border-t pt-4 flex justify-between font-bold text-lg">
                <span>ລວມທັງໝົດ</span>
                <span className="text-primary">{formatKip(total + (total >= 500000 ? 0 : 30000))}</span>
              </div>
              <Button className="w-full" size="lg" onClick={() => navigate('/checkout')}>ດຳເນີນການຊຳລະເງິນ</Button>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
};
export default Cart;
