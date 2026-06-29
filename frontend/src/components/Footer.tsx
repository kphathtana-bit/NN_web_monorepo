// Footer: chân trang — thông tin liên hệ + bản quyền
import { Link } from 'react-router-dom';
import { Facebook, Instagram, MessageCircle, Phone, Mail, MapPin } from 'lucide-react';
// Component Logo màu đỏ Premium để thay thế cho logo màu xanh cũ
const RedLogo = ({ className = "h-11 w-11" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    {/* Nền trắng ngà và viền chỉ mỏng vàng hồng sang trọng */}
    <rect x="2" y="2" width="96" height="96" rx="26" fill="#FAF9F6" stroke="hsl(350, 30%, 88%)" strokeWidth="2.5" />
    {/* Ô vuông đỏ mận chuyển sắc tinh tế bên trong */}
    <rect x="12" y="12" width="76" height="76" rx="20" fill="url(#footerRubyRedGradient)" />
    {/* Chữ thương hiệu trắng tinh khiết */}
    <text x="50" y="58" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="30" fill="#FFFFFF" textAnchor="middle" letterSpacing="-1">
      N&amp;N
    </text>
    <defs>
      <linearGradient id="footerRubyRedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="hsl(350, 82%, 58%)" />
        <stop offset="100%" stopColor="hsl(350, 78%, 46%)" />
      </linearGradient>
    </defs>
  </svg>
);

export const Footer = () => (
  <footer className="border-t mt-24 bg-gradient-to-br from-secondary/40 via-background to-accent/5">
    <div className="container py-14 grid md:grid-cols-4 gap-10 text-sm">
      {/* Cột 1: thương hiệu */}
      <div className="md:col-span-2">
        <Link to="/" className="flex items-center gap-2.5 mb-4 w-fit">
          <RedLogo className="h-11 w-11 rounded-xl ring-2 ring-primary/30" />
          <div>
            <div className="font-bold text-xl leading-none"><span className="text-gradient">N&amp;N</span>_studio</div>
            <div className="text-[10px] tracking-[0.18em] uppercase text-muted-foreground mt-1">Clothing brand · Never out of style</div>
          </div>
        </Link>
        <p className="text-muted-foreground max-w-md">
          ແບຣນເຄື່ອງນຸ່ງທັນສະໄໝຈາກນະຄອນຫຼວງວຽງຈັນ — ຄຸນນະພາບສູງ ຫມັ່ນໃຈໃນທຸກໂອກາດ.
        </p>
        {/* Mạng xã hội */}
        <div className="flex gap-2.5 mt-5">
          <a href="https://facebook.com/nn_studio" target="_blank" rel="noopener noreferrer" className="h-9 w-9 grid place-items-center rounded-full bg-card border hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-smooth shadow-sm hover:shadow-glow" title="Facebook">
            <Facebook className="h-4 w-4"/>
          </a>
          <a href="https://instagram.com/nn_studio" target="_blank" rel="noopener noreferrer" className="h-9 w-9 grid place-items-center rounded-full bg-card border hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:text-white hover:border-transparent transition-smooth shadow-sm hover:shadow-glow" title="Instagram">
            <Instagram className="h-4 w-4"/>
          </a>
          <a href="https://tiktok.com/@nn_studio" target="_blank" rel="noopener noreferrer" className="h-9 w-9 grid place-items-center rounded-full bg-card border hover:bg-black hover:text-white hover:border-black transition-smooth shadow-sm hover:shadow-glow" title="TikTok">
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.89-.74-3.94-1.78-.22-.22-.41-.47-.59-.73v7.02c.03 2.1-.73 4.26-2.24 5.73-1.65 1.68-4.14 2.45-6.43 2.05-2.27-.37-4.39-1.95-5.26-4.13-1.07-2.61-.51-5.89 1.43-7.98 1.65-1.8 4.21-2.45 6.55-1.7v4.04c-1.41-.53-3.1-.14-4.13.93-1.08 1.09-1.25 2.94-.4 4.19.8 1.25 2.41 1.83 3.82 1.4 1.34-.39 2.18-1.75 2.16-3.15V.02z"/>
            </svg>
          </a>
          <a href="https://wa.me/84352593283" target="_blank" rel="noopener noreferrer" className="h-9 w-9 grid place-items-center rounded-full bg-card border hover:bg-[#25D366] hover:text-white hover:border-[#25D366] transition-smooth shadow-sm hover:shadow-glow" title="WhatsApp">
            <MessageCircle className="h-4 w-4"/>
          </a>
        </div>
      </div>

      {/* Cột 2: liên hệ */}
      <div>
        <div className="font-semibold mb-3 text-base">ຕິດຕໍ່</div>
        <p className="text-muted-foreground flex items-center gap-2 mb-1.5"><Phone className="h-3.5 w-3.5"/>+84 35 259 3283</p>
        <p className="text-muted-foreground flex items-center gap-2 mb-1.5">
          <a href="https://wa.me/84352593283" target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-1.5 transition-smooth">
            <MessageCircle className="h-3.5 w-3.5 text-[#25D366]"/>WhatsApp: +84 35 259 3283
          </a>
        </p>
        <p className="text-muted-foreground flex items-center gap-2 mb-1.5"><Mail className="h-3.5 w-3.5"/>hello@nnstudio.la</p>
        <p className="text-muted-foreground flex items-center gap-2"><MapPin className="h-3.5 w-3.5"/>ນະຄອນຫຼວງວຽງຈັນ</p>
      </div>

      {/* Cột 3: liên kết nhanh */}
      <div>
        <div className="font-semibold mb-3 text-base">ລິ້ງດ່ວນ</div>
        <ul className="space-y-1.5 text-muted-foreground">
          <li><Link to="/products" className="hover:text-primary transition-smooth">ສິນຄ້າທັງໝົດ</Link></li>
          <li><Link to="/wishlist" className="hover:text-primary transition-smooth">ສິນຄ້າທີ່ມັກ</Link></li>
          <li><Link to="/cart" className="hover:text-primary transition-smooth">ກະຕ່າສິນຄ້າ</Link></li>
          <li><Link to="/admin/login" className="hover:text-primary transition-smooth">ເຂົ້າສູ່ລະບົບຜູ້ດູແລ</Link></li>
        </ul>
      </div>
    </div>
    <div className="border-t">
      <div className="container py-5 text-xs text-muted-foreground text-center">
        © {new Date().getFullYear()} N&amp;N_studio. ສະຫງວນລິຂະສິດທັງໝົດ.
      </div>
    </div>
  </footer>
);
