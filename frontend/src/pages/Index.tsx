// Trang chủ — Hero + sản phẩm nổi bật + benefits + CTA
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, RotateCcw, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type Product } from '@/components/ProductCard';
import { CATEGORIES } from '@/lib/categories';
import { supabase } from '@/integrations/supabase/client';

const Index = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeBenefit, setActiveBenefit] = useState(0);

  // Tải 8 sản phẩm mới nhất khi mở trang chủ
  useEffect(() => {
    supabase.from('products').select('*').order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => setProducts((data as Product[]) || []));
  }, []);

  const featured = products.filter(p => p.featured);     // Chỉ lấy sản phẩm "ເດັ່ນ"
  const bento = featured.slice(0, 5);                    // Tối đa 5 ảnh cho lưới bento

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {/* ============ HERO ============ */}
      <section className="gradient-hero relative overflow-hidden">
        {/* Hai khối blur trang trí góc — tạo chiều sâu */}
        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" aria-hidden />
        <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl" aria-hidden />

        <div className="container relative py-14 md:py-20 grid md:grid-cols-2 gap-10 md:gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium bg-background/80 px-3 py-1.5 rounded-full border shadow-soft">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              N&amp;N_studio · ຄໍເລັກຊັ່ນໃໝ່ 2026
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.05]">
              <span className="text-gradient">Never out of style</span><br/>
              <span className="text-foreground/80 text-3xl sm:text-4xl md:text-5xl">ແບຣນເຄື່ອງນຸ່ງ ສຳລັບທຸກເພດທຸກໄວ</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-md">
              ຄຸນນະພາບສູງ · ທັນສະໄຫມ່ · ຈັດສົ່ງທົ່ວປະເທດລາວ.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="gradient-primary text-primary-foreground border-0 shadow-elevated hover:shadow-glow transition-smooth">
                <Link to="/products">ຊື້ເລີຍ <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-primary/30 hover:bg-primary/5">
                <Link to="/products">ເບິ່ງສິນຄ້າທັງຫມົດ</Link>
              </Button>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-sm">
              <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /> ສົ່ງຟຣີ &gt; 500K</div>
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> ຮັບປະກັນຄຸນນະພາບ</div>
            </div>
          </div>

          {/* Lưới bento ảnh sản phẩm nổi bật */}
          <div className="grid grid-cols-3 grid-rows-3 gap-3 h-[380px] md:h-[480px]">
            {bento[0] && <img src={bento[0].image_url!} alt={bento[0].name} className="col-span-2 row-span-2 rounded-2xl object-cover w-full h-full shadow-elevated" />}
            {bento[1] && <img src={bento[1].image_url!} alt={bento[1].name} className="col-span-1 row-span-1 rounded-2xl object-cover w-full h-full shadow-soft" />}
            {bento[2] && <img src={bento[2].image_url!} alt={bento[2].name} className="col-span-1 row-span-2 rounded-2xl object-cover w-full h-full shadow-soft" />}
            {bento[3] && <img src={bento[3].image_url!} alt={bento[3].name} className="col-span-1 row-span-1 rounded-2xl object-cover w-full h-full shadow-soft" />}
            {bento[4] && <img src={bento[4].image_url!} alt={bento[4].name} className="col-span-1 row-span-1 rounded-2xl object-cover w-full h-full shadow-soft" />}
            {/* Fallback nếu chưa có sản phẩm nổi bật */}
            {bento.length === 0 && (
              <div className="col-span-3 row-span-3 rounded-2xl bg-gradient-to-br from-primary/15 to-accent/15 grid place-items-center text-muted-foreground border">
                ບໍ່ມີສິນຄ້າປັກມຸດ📌
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ============ DANH MỤC NHANH ============ */}
      <section className="container py-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-6">ເລືອກຊື້ຕາມໝວດ</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {CATEGORIES.map(c => (
            <Link
              key={c.slug}
              to={`/products?category=${c.slug}`}
              className="aspect-square rounded-2xl bg-card border shadow-soft hover:shadow-elevated hover:-translate-y-1 transition-smooth grid place-items-center p-3 text-center"
            >
              <div>
                <div className="text-2xl mb-1">{c.emoji || '👕'}</div>
                <div className="text-xs font-medium leading-tight">{c.label}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ BENEFITS (INTERACTIVE WIDGET) ============ */}
      <section className="container py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Cột trái: 4 Tab dịch vụ */}
          <div className="md:col-span-1 space-y-3">
            {[
              { i: Truck,       t: 'ສົ່ງຟຣີ', d: 'ສຳລັບອໍເດີ > 500K' },
              { i: RotateCcw,   t: 'ຄືນສິນຄ້າ 7 ມື້', d: 'ຮັບປະກັນພໍໃຈ' },
              { i: ShieldCheck, t: 'ສິນຄ້າແທ້ 100%', d: 'ຮັບປະກັນຄຸນນະພາບ' },
              { i: Headphones,  t: 'ສະຫນັບສະຫນູນ 24/7', d: 'ຕິດຕໍ່ຕະຫຼອດເວລາ' },
            ].map((b, idx) => {
              const Icon = b.i;
              const isActive = activeBenefit === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveBenefit(idx)}
                  className={`w-full text-left bg-card border rounded-2xl p-4 flex items-center gap-4 transition-smooth shadow-soft relative overflow-hidden ${
                    isActive ? 'border-primary ring-2 ring-primary/10 shadow-elevated' : 'hover:border-primary/50'
                  }`}
                >
                  {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 gradient-primary" />}
                  <div className={`h-11 w-11 rounded-xl grid place-items-center shrink-0 ${
                    isActive ? 'gradient-primary text-primary-foreground shadow-glow' : 'bg-secondary text-primary'
                  }`}>
                    <Icon className="h-5 w-5"/>
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground">{b.t}</div>
                    <div className="text-xs text-muted-foreground">{b.d}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Cột phải: Bảng chi tiết thông tin */}
          <div className="md:col-span-2 bg-gradient-to-br from-card to-accent/5 border rounded-3xl p-6 md:p-8 shadow-soft flex flex-col justify-between min-h-[250px] relative overflow-hidden">
            <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-primary/5 blur-2xl" aria-hidden />
            
            {activeBenefit === 0 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl gradient-primary grid place-items-center text-primary-foreground shadow-glow"><Truck className="h-6 w-6"/></div>
                  <h3 className="text-xl font-bold">ລາຍລະອຽດການຈັດສົ່ງຟຣີ (Free Shipping Detail)</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  ພວກເຮົາຈັດສົ່ງຟຣີທົ່ວປະເທດລາວ ສຳລັບທຸກໆອໍເດີທີ່ມີມູນຄ່າຕັ້ງແຕ່ <strong>500,000 ກີບ</strong> ຂຶ້ນໄປ.
                  ສຳລັບອໍເດີທີ່ມີມູນຄ່າຕ່ຳກວ່າ 500,000 ກີບ, ຈະມີຄ່າຈັດສົ່ງເລີ່ມຕົ້ນພຽງແຕ່ <strong>30,000 ກີບ</strong>.
                </p>
                <div className="bg-secondary/40 rounded-xl p-3.5 text-xs text-muted-foreground flex flex-col gap-1.5">
                  <div className="flex justify-between"><span>✓ ຈັດສົ່ງດ່ວນພາຍໃນນະຄອນຫຼວງວຽງຈັນ:</span><span className="font-semibold text-foreground">24 ຊົ່ວໂມງ</span></div>
                  <div className="flex justify-between"><span>✓ ຈັດສົ່ງຕ່າງແຂວງ (ຮຸ່ງອາລຸນ, ອານຸສິດ,...):</span><span className="font-semibold text-foreground">2 - 3 ວັນ</span></div>
                </div>
              </div>
            )}

            {activeBenefit === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl gradient-primary grid place-items-center text-primary-foreground shadow-glow"><RotateCcw className="h-6 w-6"/></div>
                  <h3 className="text-xl font-bold">ນະໂຍບາຍຄືນສິນຄ້າໃນ 7 ມື້ (7-Day Return Policy)</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  ຫາກສິນຄ້າທີ່ທ່ານໄດ້ຮັບບໍ່ພໍດີ ຫຼື ມີຂໍ້ບົກພ່ອງທີ່ເກີດຈາກການຜະລິດ, ທ່ານສາມາດປ່ຽນຂະໜາດ ຫຼື ຄືນສິນຄ້າໄດ້ພາຍໃນ <strong>7 ມື້</strong> ຫຼັງຈາກໄດ້ຮັບສິນຄ້າ.
                </p>
                <div className="bg-secondary/40 rounded-xl p-3.5 text-xs text-muted-foreground space-y-1">
                  <p className="font-semibold text-foreground mb-1">ເງື່ອນໄຂການປ່ຽນ/ຄືນ:</p>
                  <p>1. ສິນຄ້າຕ້ອງຢູ່ໃນສະພາບເດີມ, ບໍ່ທັນຜ່ານການຊັກ ແລະ ມີປ້າຍລາຄາຄົບຖ້ວນ.</p>
                  <p>2. ຕິດຕໍ່ຫາທີມງານພາຍໃນ 7 ມື້ຜ່ານທາງ WhatsApp ເພື່ອດຳເນີນການ.</p>
                </div>
              </div>
            )}

            {activeBenefit === 2 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl gradient-primary grid place-items-center text-primary-foreground shadow-glow"><ShieldCheck className="h-6 w-6"/></div>
                  <h3 className="text-xl font-bold">ຮັບປະກັນສິນຄ້າແທ້ 100% (100% Authentic Quality)</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  ທຸກໆຜະລິດຕະພັນຂອງ <strong>N&N_studio</strong> ແມ່ນໄດ້ຮັບການອອກແບບ ແລະ ຕັດຫຍિບຢ່າງລະມັດລະວັງດ້ວຍທີມງານມືອາຊີບ. 
                  ພວກເຮົາຮັບປະກັນເນື້ອຜ້າແທ້ 100%, ລະບາຍອາກາດໄດ້ດີ, ບໍ່ຫົດ, ແລະ ບໍ່ຍືດໃນການຊັກ.
                </p>
                <p className="text-xs text-muted-foreground italic">
                  * ຫາກກວດພົບວ່າເປັນສິນຄ້າປອມ ຫຼື ຄຸນນະພາບບໍ່ກົງກັບຮູບພາບ, ພວກເຮົາຍິນດີຄືນເງິນເຕັມຈຳນວນ 100%.
                </p>
              </div>
            )}

            {activeBenefit === 3 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl gradient-primary grid place-items-center text-primary-foreground shadow-glow"><Headphones className="h-6 w-6"/></div>
                  <h3 className="text-xl font-bold">ສະຫນັບສະຫນູນລູກຄ້າ 24/7 (Customer Support 24/7)</h3>
                </div>
                <p className="text-muted-foreground leading-relaxed text-sm">
                  ທີມງານບໍລິການລູກຄ້າຂອງພວກເຮົາຍິນດີໃຫ້ຄຳປຶກສາ ແລະ ຕອບທຸກຄຳຖາມຂອງທ່ານຕະຫຼອດ 24 ຊົ່ວໂມງ, ບໍ່ວ່າຈະເປັນການເລືອກໄຊສ໌, ສີສັນ ຫຼື ຕິດຕາມສະຖານະອໍເດີ.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <a
                    href="https://wa.me/84352593283"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs px-4 py-2.5 rounded-full transition-smooth shadow-soft hover:shadow-glow"
                  >
                    <span>ຕິດຕໍ່ທາງ WhatsApp</span>
                  </a>
                  <a
                    href="tel:+84352593283"
                    className="inline-flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-xs px-4 py-2.5 rounded-full transition-smooth shadow-soft"
                  >
                    <span>ໂທສາຍດ່ວນ: +84 35 259 3283</span>
                  </a>
                </div>
              </div>
            )}

            <div className="border-t pt-4 mt-6 text-xs text-muted-foreground flex justify-between items-center">
              <span>ຄລິກເລືອກຫົວຂໍ້ດ້ານຊ້າຍເພື່ອອ່ານເພີ່ມເຕີມ</span>
              <span className="font-semibold text-primary">N&N_studio</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SẢN PHẨM NỔI BẬT ============ */}
      <section className="container py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold">ສິນຄ້າປັກມຸດ📌</h2>
            <p className="text-muted-foreground mt-1">ສິນຄ້າຍອດນິຍົມໃນຊ່ວງນີ້✨</p>
          </div>
          <Button asChild variant="ghost"><Link to="/products">ເບິ່ງທັງໝົດ <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.slice(0, 8).map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* ============ CTA NEWSLETTER ============ */}
      <section className="container pb-16">
        <div className="rounded-3xl gradient-primary text-primary-foreground p-10 md:p-14 text-center shadow-elevated relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,white,transparent_60%)] opacity-20" aria-hidden />
          <h3 className="text-2xl md:text-4xl font-bold mb-3 relative">ຮັບສ່ວນຫຼຸດ 10% ສຳລັບອໍເດີທຳອິດ</h3>
          <p className="opacity-90 mb-6 relative">ສະໝັກຮັບຂ່າວສານ ເພື່ອບໍ່ພາດໂປຣໂມຊັນໃໝ່</p>
          <form
            onSubmit={(e) => { e.preventDefault(); }}
            className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto relative"
          >
            <input
              type="email"
              placeholder="ອີເມວຂອງທ່ານ"
              className="flex-1 rounded-full px-5 py-3 text-foreground bg-background outline-none"
            />
            <Button type="submit" size="lg" variant="secondary" className="rounded-full">ສະໝັກ</Button>
          </form>
        </div>
      </section>

      <Footer />

      {/* Floating WhatsApp Chat Widget */}
      <a
        href="https://wa.me/84352593283?text=Sabaidee!%20I%20am%20interested%20in%20your%20clothing%20products."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center justify-center h-14 w-14 rounded-full bg-[#25D366] text-white shadow-[0_4px_16px_rgba(37,211,102,0.3)] hover:bg-[#20ba5a] hover:scale-110 active:scale-95 hover:shadow-[0_8px_24px_rgba(37,211,102,0.4)] transition-all duration-300 group"
        title="WhatsApp Chat ຕິດຕໍ່"
      >
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
        </span>
        <svg className="h-7 w-7 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.966a9.9 9.9 0 0 0-6.98-2.879c-5.443 0-9.866 4.372-9.87 9.802 0 1.714.46 3.393 1.332 4.888L1.756 22.24l6.096-1.588zM17.487 14.4c-.299-.149-1.768-.872-2.042-.971-.274-.1-.474-.149-.673.15-.199.299-.772.972-.946 1.171-.174.199-.349.224-.648.075-1.122-.56-2.031-1.031-2.827-1.725-.623-.541-1.077-1.199-1.199-1.409-.122-.21-.013-.323.087-.422.09-.089.199-.234.299-.35.1-.115.133-.199.199-.332.066-.133.033-.25-.017-.35-.05-.1-.474-1.146-.649-1.57-.171-.413-.344-.356-.473-.362-.122-.007-.262-.007-.402-.007s-.367.052-.56.262c-.193.21-.737.72-.737 1.758s.755 2.038.86 2.179c.105.14 1.487 2.27 3.602 3.181 2.115.912 2.115.61 2.493.573.378-.036 1.768-.722 2.017-1.42.249-.697.249-1.295.174-1.42-.075-.125-.274-.2-.573-.349z"/>
        </svg>
      </a>
    </div>
  );
};

export default Index;
