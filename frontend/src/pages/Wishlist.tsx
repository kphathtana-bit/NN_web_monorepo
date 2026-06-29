// Trang "Sản phẩm yêu thích" — hiển thị các sản phẩm đã lưu
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type Product } from '@/components/ProductCard';
import { useWishlist } from '@/contexts/WishlistContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';

const Wishlist = () => {
  const { ids } = useWishlist();                              // Lấy mảng id từ context
  const [items, setItems] = useState<Product[]>([]);

  // Mỗi khi danh sách id thay đổi → tải lại sản phẩm tương ứng từ DB
  useEffect(() => {
    if (ids.length === 0) { setItems([]); return; }
    supabase.from('products').select('*').in('id', ids)
      .then(({ data }) => setItems((data as Product[]) || []));
  }, [ids]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container py-10 flex-1">
        <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
          <Heart className="h-8 w-8 text-accent fill-accent" />
          ສິນຄ້າທີ່ມັກ
        </h1>
        <p className="text-muted-foreground mb-8">{items.length} ລາຍການ</p>

        {items.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">ຍັງບໍ່ມີສິນຄ້າທີ່ມັກ</p>
            <Button asChild className="gradient-primary text-primary-foreground border-0">
              <Link to="/products">ເບິ່ງສິນຄ້າ</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {items.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
};
export default Wishlist;
