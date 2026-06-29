// Header: thanh điều hướng cố định trên đỉnh trang
import { useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, Heart, MessageCircle, User, LogOut, ChevronDown } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { Button } from '@/components/ui/button';
import logo from '@/assets/logo-nn-green.png';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { User as SupabaseUser } from '@supabase/supabase-js';

// Định nghĩa kiểu dữ liệu cho profile (dựa trên bảng profiles của bạn)
interface Profile {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  // Thêm các trường khác nếu cần
}

export const Header = () => {
  const { count } = useCart();
  const { ids } = useWishlist();
  const nav = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        fetchProfileAndRole(u.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        fetchProfileAndRole(u.id);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfileAndRole = async (userId: string) => {
    try {
      const { data: profData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (profData) setProfile(profData as Profile);

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      setIsAdmin(!!roleData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('ອອກຈາກລະບົບສຳເລັດ (Đăng xuất thành công!)');
    setDropdownOpen(false);
    nav('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src={logo}
            alt="N&N Studio"
            className="h-10 w-10 rounded-xl object-cover ring-2 ring-primary/20 group-hover:ring-primary/60 transition-smooth"
          />
          <div className="leading-tight">
            <div className="text-lg font-bold tracking-tight">
              <span className="text-gradient">N&amp;N</span>_studio
            </div>
            <div className="text-[10px] text-muted-foreground tracking-[0.18em] uppercase">Never out of style</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <NavLink to="/" end className={({isActive}) => isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground transition-smooth'}>ໜ້າຫຼັກ</NavLink>
          <NavLink to="/products" className={({isActive}) => isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground transition-smooth'}>ສິນຄ້າທັງໝົດ</NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={({isActive}) => isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground transition-smooth'}>ຜູ້ດູແລ</NavLink>
          )}
        </nav>

        <div className="flex items-center gap-1.5">
          <Button asChild variant="ghost" size="icon" className="text-[#25D366] hover:text-[#20ba5a] hover:bg-[#25D366]/5 transition-smooth">
            <a href="https://wa.me/8562098765432" target="_blank" rel="noopener noreferrer" title="WhatsApp ຕິດຕໍ່">
              <MessageCircle className="h-5 w-5" />
            </a>
          </Button>

          <Button asChild variant="ghost" size="icon" className="relative">
            <Link to="/wishlist" aria-label="ສິນຄ້າທີ່ມັກ">
              <Heart className="h-5 w-5" />
              {ids.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-accent text-accent-foreground text-[10px] rounded-full h-4 min-w-4 px-1 grid place-items-center font-bold">{ids.length}</span>
              )}
            </Link>
          </Button>

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <Button
                variant="ghost"
                size="sm"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary border transition-smooth"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase shrink-0">
                  {profile?.full_name ? profile.full_name[0] : (user.email ? user.email[0] : 'U')}
                </div>
                <span className="hidden sm:inline text-xs font-semibold max-w-[100px] truncate">
                  {profile?.full_name || (user.email ? user.email.split('@')[0] : 'User')}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </Button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-card/95 backdrop-blur-xl border rounded-2xl shadow-elevated p-3 space-y-2.5 z-50 animate-scale-in">
                  <div className="px-2 py-1.5 border-b text-left">
                    <div className="font-bold text-sm truncate">{profile?.full_name || 'ສະມາຊິກ'}</div>
                    <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                    {profile?.phone && <div className="text-[10px] text-muted-foreground mt-0.5">{profile.phone}</div>}
                  </div>
                  
                  <div className="space-y-0.5 text-left">
                    {isAdmin && (
                      <Button asChild variant="ghost" size="sm" className="w-full justify-start text-xs rounded-lg hover:bg-primary/10 hover:text-primary transition-smooth" onClick={() => setDropdownOpen(false)}>
                        <Link to="/admin">
                          <ShieldCheck className="h-4 w-4 mr-2" />
                          ລະບົບຜູ້ດູແລ (Trang Admin)
                        </Link>
                      </Button>
                    )}
                    
                    <Button asChild variant="ghost" size="sm" className="w-full justify-start text-xs rounded-lg hover:bg-accent transition-smooth" onClick={() => setDropdownOpen(false)}>
                      <Link to="/wishlist">
                        <Heart className="h-4 w-4 mr-2 text-rose-500" />
                        ສິນຄ້າທີ່ມັກ ({ids.length})
                      </Link>
                    </Button>
                  </div>

                  <div className="pt-1.5 border-t">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive transition-smooth"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      ອອກຈາກລະບົບ (Đăng xuất)
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex rounded-full hover:bg-secondary/60 transition-smooth">
              <Link to="/login">
                <User className="h-4 w-4 mr-1.5" />
                ເຂົ້າສູ່ລະບົບ
              </Link>
            </Button>
          )}

          <Button asChild size="sm" className="relative gradient-primary text-primary-foreground border-0 shadow-soft hover:shadow-glow transition-smooth">
            <Link to="/cart">
              <ShoppingBag className="h-4 w-4 mr-1.5" />
              ກະຕ່າ
              {count > 0 && <span className="ml-2 rounded-full bg-primary-foreground text-primary text-xs px-2 py-0.5 font-bold">{count}</span>}
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};