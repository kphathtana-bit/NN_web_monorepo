/* eslint-disable @typescript-eslint/no-explicit-any */
// Header: thanh điều hướng chính — logo, menu, giỏ hàng, user
import { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Menu, X, User, LogOut, ChevronDown, ShieldCheck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { Button } from '@/components/ui/button';
// Component Logo màu đỏ Premium để thay thế cho logo màu xanh cũ
const RedLogo = ({ className = "h-10 w-10" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} xmlns="http://www.w3.org/2000/svg">
    {/* Nền trắng ngà và viền chỉ mỏng vàng hồng sang trọng */}
    <rect x="2" y="2" width="96" height="96" rx="26" fill="#FAF9F6" stroke="hsl(350, 30%, 88%)" strokeWidth="2.5" />
    {/* Ô vuông đỏ mận chuyển sắc tinh tế bên trong */}
    <rect x="12" y="12" width="76" height="76" rx="20" fill="url(#headerRubyRedGradient)" />
    {/* Chữ thương hiệu trắng tinh khiết */}
    <text x="50" y="58" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="30" fill="#FFFFFF" textAnchor="middle" letterSpacing="-1">
      N&amp;N
    </text>
    <defs>
      <linearGradient id="headerRubyRedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="hsl(350, 82%, 58%)" />
        <stop offset="100%" stopColor="hsl(350, 78%, 46%)" />
      </linearGradient>
    </defs>
  </svg>
);

import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const Header = () => {
  const { count } = useCart();
  const { ids } = useWishlist();
  const nav = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Lấy thông tin user hiện tại
  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        setProfile(prof);
        if (session.user.email?.toLowerCase() === 'khampongptn08@gmail.com') {
          setIsAdmin(true);
        } else {
          const { data: adminRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', session.user.id)
            .eq('role', 'admin')
            .maybeSingle();
          setIsAdmin(!!adminRole);
        }
      }
    };
    getUser();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setProfile(null);
        setIsAdmin(false);
      } else {
        getUser();
      }
    });
    return () => { listener.subscription.unsubscribe(); };
  }, []);

  // Đóng dropdown khi click ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setDropdownOpen(false);
    toast.success('ອອກຈາກລະບົບສຳເລັດ');
    nav('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-smooth hover:text-primary ${isActive ? 'text-primary' : 'text-foreground/70'}`;

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-xl">
      <div className="container flex items-center justify-between h-16 gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <RedLogo className="h-10 w-10 rounded-xl ring-2 ring-primary/20" />
          <div className="hidden sm:block">
            <div className="font-bold text-lg leading-none"><span className="text-gradient">N&amp;N</span>_studio</div>
            <div className="text-[9px] tracking-[0.15em] uppercase text-muted-foreground mt-0.5">Never out of style</div>
          </div>
        </Link>

        {/* Desktop Navigation — chỉ 3 link chính giống ảnh gốc */}
        <nav className="hidden md:flex items-center gap-6">
          <NavLink to="/" className={navLinkClass} end>ໜ້າຫຼັກ</NavLink>
          <NavLink to="/products" className={navLinkClass}>ສິນຄ້າທັງໝົດ</NavLink>
          <NavLink to="/admin" className={navLinkClass}>ຜູ້ດູແລ</NavLink>
        </nav>

        {/* Right side: icons + buttons */}
        <div className="flex items-center gap-2">
          {/* Wishlist heart icon */}
          <Link
            to="/wishlist"
            className="relative h-9 w-9 grid place-items-center rounded-full hover:bg-accent transition-smooth"
            title="ສິນຄ້າທີ່ມັກ"
          >
            <Heart className="h-5 w-5" />
            {ids.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full grid place-items-center">
                {ids.length}
              </span>
            )}
          </Link>

          {/* User dropdown hoặc Login button */}
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 h-9 px-3 rounded-full bg-card border hover:border-primary/50 transition-smooth text-sm"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline max-w-[80px] truncate">
                  {profile?.full_name || user.email?.split('@')[0] || 'User'}
                </span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-card border rounded-2xl shadow-elevated py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2 border-b mb-1">
                    <div className="text-sm font-semibold truncate">{profile?.full_name || 'User'}</div>
                    <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => { setDropdownOpen(false); nav('/admin'); }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-accent transition-smooth flex items-center gap-2"
                    >
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      ແດັຊບອດ Admin
                    </button>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-accent transition-smooth flex items-center gap-2 text-red-500"
                  >
                    <LogOut className="h-4 w-4" />
                    ອອກຈາກລະບົບ
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Button asChild variant="ghost" size="sm" className="text-sm">
              <Link to="/login">ເຂົ້າສູ່ລະບົບ</Link>
            </Button>
          )}

          {/* Nút giỏ hàng xanh — ກະຕ່າ */}
          <Button asChild size="sm" className="gradient-primary text-primary-foreground rounded-full px-4 shadow-soft hover:shadow-glow transition-smooth gap-1.5">
            <Link to="/cart">
              <ShoppingBag className="h-4 w-4" />
              <span>ກະຕ່າ</span>
              {count > 0 && (
                <span className="bg-white/20 text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-0.5">
                  {count}
                </span>
              )}
            </Link>
          </Button>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden h-9 w-9 grid place-items-center rounded-full hover:bg-accent transition-smooth"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-background/95 backdrop-blur-xl animate-fade-in">
          <nav className="container py-4 flex flex-col gap-1">
            <NavLink to="/" className={navLinkClass} end onClick={() => setMobileMenuOpen(false)}>
              <div className="py-2.5 px-3 rounded-xl hover:bg-accent transition-smooth">🏠 ໜ້າຫຼັກ</div>
            </NavLink>
            <NavLink to="/products" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
              <div className="py-2.5 px-3 rounded-xl hover:bg-accent transition-smooth">🛍️ ສິນຄ້າທັງໝົດ</div>
            </NavLink>
            <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
              <div className="py-2.5 px-3 rounded-xl hover:bg-accent transition-smooth">🛡️ ຜູ້ດູແລ</div>
            </NavLink>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
