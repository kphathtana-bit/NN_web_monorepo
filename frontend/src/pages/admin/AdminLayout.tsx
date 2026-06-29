import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Users, ShoppingCart, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { AdminGuard } from '@/components/AdminGuard';

const items = [
  { to: '/admin', icon: LayoutDashboard, label: 'ພາບລວມ', end: true },
  { to: '/admin/products', icon: Package, label: 'ສິນຄ້າ' },
  { to: '/admin/orders', icon: ShoppingCart, label: 'ຄຳສັ່ງຊື້' },
  { to: '/admin/customers', icon: Users, label: 'ລູກຄ້າ' },
];

const AdminLayout = () => {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email || ''));
  }, []);
  const logout = async () => { await supabase.auth.signOut(); nav('/admin/login'); };

  return (
    <AdminGuard>
      <div className="min-h-screen flex flex-col md:flex-row bg-secondary/30">
        {/* Desktop Sidebar (hidden on mobile) */}
        <aside className="hidden md:flex w-64 bg-card border-r flex-col shrink-0">
          <Link to="/" className="p-6 border-b flex flex-col gap-1">
            <div className="font-bold text-lg text-gradient">N&N</div>
            <div className="text-xs text-muted-foreground">ລະບົບຜູ້ດູແລ (Admin Panel)</div>
          </Link>
          <nav className="p-3 space-y-1 flex-1">
            {items.map(i => (
              <NavLink key={i.to} to={i.to} end={i.end}
                className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-smooth ${isActive ? 'bg-primary text-primary-foreground shadow-soft shadow-primary/20' : 'hover:bg-accent'}`}>
                <i.icon className="h-4 w-4" />{i.label}
              </NavLink>
            ))}
          </nav>
          <div className="p-3 border-t bg-secondary/10">
            <div className="text-[10px] text-muted-foreground px-3 mb-2 truncate" title={email}>{email}</div>
            <Button variant="ghost" size="sm" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive transition-smooth" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />ອອກຈາກລະບົບ
            </Button>
          </div>
        </aside>

        {/* Mobile Top Header Bar */}
        <header className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/90 backdrop-blur-md px-4 shadow-sm">
          <Link to="/" className="flex items-center gap-2">
            <div className="font-bold text-base text-gradient">N&N</div>
            <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold">Admin</span>
          </Link>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:bg-destructive/10 hover:text-destructive rounded-full transition-smooth" onClick={logout} title="ອອກຈາກລະບົບ">
            <LogOut className="h-4 w-4" />
          </Button>
        </header>

        {/* Admin Content View */}
        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 overflow-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Tab Navigation */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-card/90 backdrop-blur-md border-t flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-safe">
          {items.map(i => (
            <NavLink key={i.to} to={i.to} end={i.end}
              className={({ isActive }) => `flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-semibold transition-smooth ${isActive ? 'text-primary scale-105' : 'text-muted-foreground hover:text-foreground'}`}>
              {({ isActive }) => (
                <>
                  <i.icon className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'stroke-[2.5px]' : ''}`} />
                  <span>{i.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </AdminGuard>
  );
};
export default AdminLayout;
