import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ShoppingBag, ChevronLeft, Minus, Plus, Check, MessageCircle, Star, MessageSquare } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useCart } from '@/contexts/CartContext';
import { formatKip } from '@/lib/format';
import { toast } from 'sonner';
import type { Product } from '@/components/ProductCard';
import type { ProductReview } from '@/types/reviews';

type ImgRow = { id: string; url: string };
type ColorRow = { id: string; name: string; hex: string };
type SizeRow = { id: string; label: string };

const ProductDetail = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [imgs, setImgs] = useState<ImgRow[]>([]);
  const [colors, setColors] = useState<ColorRow[]>([]);
  const [sizes, setSizes] = useState<SizeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  // States cho Reviews & Ratings
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [revRating, setRevRating] = useState(5);
  const [reviewerName, setReviewerName] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Lấy thông tin user đăng nhập để điền sẵn tên đánh giá
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUser(user);
      if (user) {
        supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
          .then(({ data }) => {
            if (data?.full_name) {
              setReviewerName(data.full_name);
            } else if (user.email) {
              setReviewerName(user.email.split('@')[0]);
            }
          });
      }
    });
  }, []);

  // Load reviews on product load
    const loadReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('product_reviews' as any)
        .select('*')
        .eq('product_id', id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setReviews(data as any || []);
    } catch (err) {
      console.warn('Supabase product_reviews table may not exist. Falling back to localStorage.', err);
      const local = localStorage.getItem(`reviews_${id}`);
      if (local) {
        const parsed = (JSON.parse(local) || []).filter((r: any) => r && r.id && !r.id.startsWith('mock-'));
        setReviews(parsed);
      } else {
        setReviews([]);
      }
    }
  };

  useEffect(() => {
    if (id) {
      loadReviews();
    }
  }, [id]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim()) {
      toast.error('ກະລຸນາໃສ່ຊື່ຂອງທ່ານ');
      return;
    }
    if (!revComment.trim()) {
      toast.error('ກະລຸນາຂຽນຄຳຄິດເຫັນ');
      return;
    }

    setSubmittingReview(true);
    const newReview: ProductReview = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      product_id: id!,
      customer_name: reviewerName.trim(),
      rating: revRating,
      comment: revComment.trim(),
      created_at: new Date().toISOString()
    };

    try {
      const { error } = await supabase.from('product_reviews' as any).insert({
        product_id: newReview.product_id,
        customer_name: newReview.customer_name,
        rating: newReview.rating,
        comment: newReview.comment
      });

      if (error) throw error;
      
      toast.success('ສົ່ງຄຳຄິດເຫັນສຳເລັດ!');
      loadReviews();
      setRevComment('');
    } catch (err) {
      console.warn('Could not insert to Supabase, saving to local.', err);
      // LocalStorage fallback
      const updatedReviews = [newReview, ...reviews];
      localStorage.setItem(`reviews_${id}`, JSON.stringify(updatedReviews));
      setReviews(updatedReviews);
      toast.success('ສົ່ງຄຳຄິດເຫັນສຳເລັດ! (ບັນທຶກແບບ Local)');
      setRevComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      supabase.from('products').select('*').eq('id', id).maybeSingle(),
      supabase.from('product_images').select('id,url').eq('product_id', id).order('sort_order'),
      supabase.from('product_colors').select('id,name,hex').eq('product_id', id),
      supabase.from('product_sizes').select('id,label').eq('product_id', id).order('created_at'),
    ]).then(([p, im, co, sz]) => {
      setProduct(p.data as Product | null);
      setImgs((im.data as ImgRow[]) || []);
      setColors((co.data as ColorRow[]) || []);
      setSizes((sz.data as SizeRow[]) || []);
      setLoading(false);
      setActiveImg(0);
      setColor(null); setSize(null);
      if (p.data) {
        const cat = (p.data as any).category;
        const q = supabase.from('products').select('*').neq('id', id).limit(8);
        (cat ? q.eq('category', cat) : q).then(async ({ data: rel }) => {
          const list = (rel as Product[]) || [];
          if (list.length < 4) {
            const { data: more } = await supabase.from('products').select('*').neq('id', id).limit(8);
            const seen = new Set(list.map(x => x.id));
            for (const m of (more as Product[]) || []) {
              if (!seen.has(m.id)) { list.push(m); seen.add(m.id); }
              if (list.length >= 8) break;
            }
          }
          setRelated(list.slice(0, 8));
        });
      }
    });
  }, [id]);

  if (loading) return (
    <div className="min-h-screen flex flex-col"><Header /><div className="container py-20 text-center text-muted-foreground flex-1">ກຳລັງໂຫລດ...</div><Footer /></div>
  );
  if (!product) return (
    <div className="min-h-screen flex flex-col"><Header />
      <div className="container py-20 text-center flex-1">
        <p className="text-muted-foreground mb-4">ບໍ່ພົບສິນຄ້ານີ້</p>
        <Button asChild><Link to="/products">ກັບໄປສິນຄ້າ</Link></Button>
      </div><Footer />
    </div>
  );

  const gallery = imgs.length > 0
    ? imgs.map(i => i.url)
    : (product.image_url ? [product.image_url] : ['/placeholder.svg']);

  const handleAdd = () => {
    if (colors.length > 0 && !color) { toast.error('ກະລຸນາເລືອກສີ'); return; }
    if (sizes.length > 0 && !size) { toast.error('ກະລຸນາເລືອກຂະໜາດ'); return; }
    const suffix = [color, size].filter(Boolean).join(' / ');
    add({ id: `${product.id}|${color || ''}|${size || ''}`, name: suffix ? `${product.name} (${suffix})` : product.name, price: Number(product.price), image_url: gallery[0] }, qty);
    toast.success('ເພີ່ມເຂົ້າກະຕ່າແລ້ວ');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container py-8 flex-1">
        <button onClick={() => nav(-1)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ChevronLeft className="h-4 w-4" /> ກັບຄືນ
        </button>

        <div className="grid lg:grid-cols-2 gap-10">
          <div className="space-y-3">
            <div className="aspect-square rounded-3xl overflow-hidden bg-muted">
              <img src={gallery[activeImg]} alt={product.name} className="w-full h-full object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {gallery.map((src, i) => (
                  <button key={i} onClick={() => setActiveImg(i)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-smooth ${activeImg === i ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {product.category && <span className="text-xs uppercase tracking-wider text-muted-foreground">{product.category}</span>}
            <h1 className="text-4xl font-bold leading-tight">{product.name}</h1>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold text-red-600">{formatKip(product.price)}</span>
              {(product.stock ?? 0) > product.price && (
                <span className="text-sm text-muted-foreground line-through">ລາຄາປົກກະຕິ: {formatKip(product.stock!)}</span>
              )}
            </div>
            {product.description && <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{product.description}</p>}

            {colors.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">ສີ</span>
                  <span className="text-sm text-muted-foreground">{color || '—'}</span>
                </div>
                <div className="flex gap-3 flex-wrap">
                  {colors.map(c => (
                    <button key={c.id} onClick={() => setColor(c.name)} title={c.name}
                      className={`h-10 w-10 rounded-full border-2 flex items-center justify-center transition-smooth ${color === c.name ? 'border-primary scale-110' : 'border-border'}`}
                      style={{ backgroundColor: c.hex }}>
                      {color === c.name && <Check className="h-4 w-4 text-white drop-shadow" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div>
                <div className="font-semibold mb-3">ຂະໜາດ</div>
                <div className="grid grid-cols-4 gap-2">
                  {sizes.map(s => (
                    <button key={s.id} onClick={() => setSize(s.label)}
                      className={`h-12 rounded-xl border-2 font-semibold transition-smooth ${size === s.label ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/50'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border rounded-xl">
                  <Button size="icon" variant="ghost" onClick={() => setQty(q => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></Button>
                  <span className="w-10 text-center font-semibold">{qty}</span>
                  <Button size="icon" variant="ghost" onClick={() => setQty(q => q + 1)}><Plus className="h-4 w-4" /></Button>
                </div>
                <Button size="lg" className="flex-1" onClick={handleAdd}>
                  <ShoppingBag className="h-4 w-4 mr-2" /> ເພີ່ມເຂົ້າກະຕ່າ
                </Button>
              </div>

              <Button asChild variant="outline" size="lg" className="w-full border-[#25D366] hover:bg-[#25D366]/5 text-[#25D366] hover:text-[#20ba5a] transition-smooth">
                <a
                  href={`https://wa.me/8562098765432?text=${encodeURIComponent(
                    `ສະບາຍດີ! ຂ້ອຍສົນໃຈສິນຄ້ານີ້:\n- ຊື່ສິນຄ້າ: ${product.name}\n- ລາຄາ: ${formatKip(product.price)}\n- ຈຳນວນ: ${qty}${color ? `\n- ສີ: ${color}` : ''}${size ? `\n- ຂະໜາດ: ${size}` : ''}\nລິ້ງສິນຄ້າ: ${window.location.href}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-5 w-5 mr-2" />
                  ປຶກສາຜ່ານ WhatsApp (Chat via WhatsApp)
                </a>
              </Button>
            </div>

          </div>
        </div>

        {/* ============ REVIEWS & RATINGS SECTION ============ */}
        <div className="mt-20 border-t pt-16">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Cột 1 & 2: Danh sách đánh giá */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <MessageSquare className="h-6 w-6 text-primary" />
                    ຄຳຄິດເຫັນ ແລະ ໃຫ້ຄະແນນ ({reviews.length})
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">ຄຳເຫັນຈາກລູກຄ້າທີ່ເຄີຍຊື້ສິນຄ້ານີ້</p>
                </div>
                {/* Điểm trung bình */}
                {reviews.length > 0 && (
                  <div className="text-right">
                    <div className="text-3xl font-extrabold text-foreground flex items-center gap-1.5 justify-end">
                      <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
                      {(reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)}
                    </div>
                    <span className="text-xs text-muted-foreground">ຄະແນນສະເລ່ຍ</span>
                  </div>
                )}
              </div>

              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {reviews.map((rev) => (
                  <div key={rev.id} className="bg-card border rounded-2xl p-5 shadow-soft hover:shadow-elevated transition-smooth space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-sm text-foreground">{rev.customer_name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {new Date(rev.created_at).toLocaleDateString('lo-LA', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                    {/* Hàng sao đánh giá */}
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-muted/40'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed italic">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}

                {reviews.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground border rounded-2xl bg-secondary/10">
                    ຍັງບໍ່ມີຄຳຄິດເຫັນເທື່ອ. ຂຽນຄຳຄິດເຫັນເປັນຄົນທຳອິດເລີຍ!
                  </div>
                )}
              </div>
            </div>

            {/* Cột 3: Form viết đánh giá */}
            <div className="lg:col-span-1">
              <form onSubmit={handleSubmitReview} className="bg-gradient-to-br from-card to-accent/5 border rounded-3xl p-6 shadow-soft space-y-4">
                <div>
                  <h3 className="font-bold text-lg">ຂຽນຄຳຄິດເຫັນຂອງທ່ານ</h3>
                  <p className="text-xs text-muted-foreground">ແບ່ງປັນປະສົບການການນຳໃຊ້ສິນຄ້າຂອງທ່ານ</p>
                </div>

                {/* Chọn số sao */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">ຄະແນນ (Rating) *</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRevRating(s)}
                        className="transition-smooth transform hover:scale-125"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            s <= revRating ? 'fill-amber-400 text-amber-400' : 'text-muted/40'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tên khách hàng */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">ຊື່ຂອງທ່ານ *</label>
                  <input
                    type="text"
                    required
                    placeholder="ໃສ່ຊື່ຂອງທ່ານ..."
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    className="w-full bg-background border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary transition-smooth"
                  />
                </div>

                {/* Bình luận */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">ຄຳຄິດເຫັນຂອງທ່ານ *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="ຂຽນຄຳຄິດເຫັນຢູ່ບ່ອນນີ້..."
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    className="w-full bg-background border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary transition-smooth resize-none"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submittingReview}>
                  {submittingReview ? 'ກຳລັງສົ່ງ...' : 'ສົ່ງຄຳຄິດເຫັນ'}
                </Button>
              </form>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-20">
            <h2 className="text-2xl font-bold mb-6">ສິນຄ້າທີ່ກ່ຽວຂ້ອງ</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {related.map(r => (
                <Link key={r.id} to={`/products/${r.id}`} className="group rounded-2xl overflow-hidden bg-card border shadow-soft hover:shadow-elevated transition-smooth">
                  <div className="aspect-square bg-muted overflow-hidden">
                    {r.image_url && <img src={r.image_url} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition-smooth" />}
                  </div>
                  <div className="p-3">
                    <div className="font-medium text-sm line-clamp-1">{r.name}</div>
                    <div className="text-primary font-bold text-sm mt-1">{formatKip(r.price)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
};

export default ProductDetail;
