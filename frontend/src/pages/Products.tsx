// Trang danh sách tất cả sản phẩm — có lọc theo danh mục, tìm kiếm, sắp xếp
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type Product } from '@/components/ProductCard';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/utils';
import { Search, SlidersHorizontal } from 'lucide-react';

// Kiểu cho lựa chọn sắp xếp
type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'name';

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const catParam = searchParams.get('category');

  const [products, setProducts] = useState<Product[]>([]);                  // Toàn bộ sản phẩm từ DB
  const [q, setQ] = useState('');                                            // Từ khoá tìm kiếm
  const [active, setActive] = useState<string>(catParam || 'all');           // Slug danh mục đang chọn ('all' = tất cả)
  const [sort, setSort] = useState<SortKey>('newest');                       // Kiểu sắp xếp hiện tại

  // Tải sản phẩm 1 lần khi mở trang
  useEffect(() => {
    supabase.from('products').select('*').order('created_at', { ascending: false })
      .then(({ data }) => setProducts((data as Product[]) || []));
  }, []);

  // Đồng bộ active category khi URL query param thay đổi
  useEffect(() => {
    if (catParam) {
      setActive(catParam);
    } else {
      setActive('all');
    }
  }, [catParam]);

  // Tập hợp slug được phép hiển thị (nếu chọn parent thì gồm cả children)
  const selectedSlugs = useMemo(() => {
    if (active === 'all') return null;                                       // null = không lọc
    const parent = CATEGORIES.find(c => c.slug === active);
    if (parent?.children) return new Set([parent.slug, ...parent.children.map(c => c.slug)]);
    return new Set([active]);
  }, [active]);

  // Áp dụng filter + tìm kiếm + sắp xếp
  const filtered = useMemo(() => {
    const list = products.filter(p => {
      const matchCat = !selectedSlugs || (p.category && selectedSlugs.has(p.category));
      const matchQ = p.name.toLowerCase().includes(q.toLowerCase()) ||
        (p.category || '').toLowerCase().includes(q.toLowerCase());
      return matchCat && matchQ;
    });
    // Sắp xếp (tạo bản sao để không đột biến mảng gốc)
    const sorted = [...list];
    if (sort === 'price-asc')  sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name')       sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [products, selectedSlugs, q, sort]);

  // Component chip nhỏ cho danh mục
  const Chip = ({ slug, label }: { slug: string; label: string }) => (
    <button
      onClick={() => {
        setSearchParams(slug === 'all' ? {} : { category: slug });
        setActive(slug);
      }}
      className={cn(
        'px-4 py-2 rounded-full text-sm font-medium border transition-smooth whitespace-nowrap',
        active === slug
          ? 'gradient-primary text-primary-foreground border-transparent shadow-soft'
          : 'bg-background text-foreground border-border hover:border-primary hover:text-primary'
      )}
    >{label}</button>
  );

  const activeParent = CATEGORIES.find(c => c.slug === active);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container py-10 flex-1">
        {/* Tiêu đề trang */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2">ສິນຄ້າທັງຫມົດ</h1>
          <p className="text-muted-foreground">{filtered.length} ລາຍການ</p>
        </div>

        {/* Hàng công cụ: tìm kiếm + sắp xếp */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ຄົ້ນຫາສິນຄ້າ..."
              value={q}
              onChange={e => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="w-full sm:w-56">
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">ໃໝ່ສຸດ</SelectItem>
              <SelectItem value="price-asc">ລາຄາ: ຕ່ຳ → ສູງ</SelectItem>
              <SelectItem value="price-desc">ລາຄາ: ສູງ → ຕ່ຳ</SelectItem>
              <SelectItem value="name">ຊື່ A → Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Hàng danh mục chính */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
          <Chip slug="all" label="ທັງໝົດ" />
          {CATEGORIES.map(c => <Chip key={c.slug} slug={c.slug} label={c.label} />)}
        </div>

        {/* Sub-category (chỉ hiển thị khi parent có children) */}
        {activeParent?.children && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-6 pl-1">
            {activeParent.children.map(c => <Chip key={c.slug} slug={c.slug} label={c.label} />)}
          </div>
        )}

        {/* Lưới sản phẩm */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 mt-4">
          {filtered.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">ບໍ່ມີສິນຄ້າໃນໝວດນີ້</div>
        )}
      </section>
      <Footer />
    </div>
  );
};
export default Products;
