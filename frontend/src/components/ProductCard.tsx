// Thẻ hiển thị 1 sản phẩm trong lưới
import { ShoppingBag, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { formatKip } from '@/lib/format';
import { getCategoryLabel } from '@/lib/categories';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// Kiểu Product dùng chung toàn app
export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  featured?: boolean;
  stock?: number;
};

export const ProductCard = ({ product, className = '' }: { product: Product; className?: string }) => {
  const { add } = useCart();                                       // Hàm thêm vào giỏ
  const { toggle, has } = useWishlist();                           // Hàm bật/tắt yêu thích
  const liked = has(product.id);                                   // Đang được yêu thích?

  const originalPrice = product.stock || 0;
  const hasDiscount = originalPrice > product.price;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - product.price) / originalPrice) * 100) : 0;

  return (
    <div className={cn(
      // group: cho phép hover ảnh hưởng tới children; rounded + shadow để bo mềm
      'group rounded-2xl overflow-hidden bg-card border shadow-soft hover:shadow-elevated transition-smooth flex flex-col relative',
      className,
    )}>
      {/* Khu vực ảnh — bấm vào mở trang chi tiết */}
      <Link to={`/products/${product.id}`} className="relative aspect-[4/5] overflow-hidden bg-muted block">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-smooth duration-500"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-muted-foreground text-xs">ບໍ່ມີຮູບ</div>
        )}

        {/* Badge Giảm giá màu đỏ ở góc trái phía trên ảnh giống như ảnh thiết kế */}
        {hasDiscount && (
          <span className="absolute top-3 left-3 text-[11px] bg-red-600 text-white px-2.5 py-1 rounded-full font-bold shadow-soft z-10">
            -{discountPercent}%
          </span>
        )}

        {/* Badge "ເດັ່ນ" (Featured) */}
        {product.featured && (
          <span className={cn("absolute top-3 text-[11px] gradient-accent text-accent-foreground px-2.5 py-1 rounded-full font-semibold shadow-soft", hasDiscount ? "left-18" : "left-3")}>
            ເດັ່ນ
          </span>
        )}

        {/* Nút yêu thích — góc dưới phải */}
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); toggle(product.id); }}
          aria-label="ມັກ"
          className={cn(
            'absolute bottom-3 right-3 h-9 w-9 grid place-items-center rounded-full bg-background/90 backdrop-blur border shadow-soft transition-smooth hover:scale-110',
            liked && 'bg-accent text-accent-foreground border-accent'
          )}
        >
          <Heart className={cn('h-4 w-4', liked && 'fill-current')} />
        </button>
      </Link>

      {/* Thông tin sản phẩm */}
      <div className="p-4 flex flex-col flex-1 gap-1.5">
        {/* Nhãn danh mục hiển thị nhỏ gọn phía trên tiêu đề */}
        {product.category && (
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
            {getCategoryLabel(product.category)}
          </span>
        )}

        <Link to={`/products/${product.id}`} className="font-semibold leading-tight line-clamp-2 hover:text-primary transition-smooth h-10">
          {product.name}
        </Link>
        {product.description && <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>}
        
        <div className="mt-auto flex items-center justify-between pt-2 border-t border-muted">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-bold text-red-600 text-[15px]">{formatKip(product.price)}</span>
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through font-normal">{formatKip(originalPrice)}</span>
            )}
          </div>
          <Button
            size="sm"
            className="gradient-primary text-primary-foreground border-0 hover:shadow-glow transition-smooth h-8 w-8 p-0 shrink-0"
            onClick={() => { add(product); toast.success('ເພີ່ມເຂົ້າກະຕ່າແລ́ວ'); }}
          >
            <ShoppingBag className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
