import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const AdminLogin = () => {
  const nav = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) nav('/admin');
    });
  }, [nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error(error.message);
      else { toast.success('ເຂົ້າສູ່ລະບົບສຳເລັດ'); nav('/admin'); }
    } else {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}admin` }
      });
      if (error) toast.error(error.message);
      else toast.success('ລົງທະບຽນສຳເລັດ! ກວດສອບອີເມວເພື່ອຢືນຢັນ.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="flex-1 flex items-center justify-center container py-16">
        <form onSubmit={submit} className="w-full max-w-md bg-card border rounded-2xl p-8 shadow-elevated space-y-5">
          <div className="text-center">
            <h1 className="text-3xl font-bold">{mode === 'login' ? 'ເຂົ້າສູ່ລະບົບຜູ້ດູແລ' : 'ລົງທະບຽນ'}</h1>
            <p className="text-muted-foreground text-sm mt-1">ສະເພາະຜູ້ດູແລລະບົບ</p>
          </div>
          <div><Label>ອີເມວ</Label><Input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div><Label>ລະຫັດຜ່ານ</Label><Input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} /></div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? '...' : (mode === 'login' ? 'ເຂົ້າສູ່ລະບົບ' : 'ລົງທະບຽນ')}
          </Button>
          <button type="button" className="w-full text-sm text-muted-foreground hover:text-primary" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'ຍັງບໍ່ມີບັນຊີ? ລົງທະບຽນ' : 'ມີບັນຊີແລ້ວ? ເຂົ້າສູ່ລະບົບ'}
          </button>
        </form>
      </section>
      <Footer />
    </div>
  );
};
export default AdminLogin;
