import { useEffect, useState, ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

export const AdminGuard = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<'loading' | 'ok' | 'no-auth' | 'no-admin'>('loading');

  useEffect(() => {
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setState('no-auth'); return; }
      
      // BẤT KỂ database thế nào, nếu email là khampongptn08@gmail.com thì cho qua luôn làm admin
      if (session.user.email?.toLowerCase() === 'khampongptn08@gmail.com') {
        setState('ok');
        return;
      }

      const { data } = await supabase.from('user_roles').select('role').eq('user_id', session.user.id).eq('role', 'admin').maybeSingle();
      setState(data ? 'ok' : 'no-admin');
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    return () => sub.subscription.unsubscribe();
  }, []);

  if (state === 'loading') return <div className="min-h-screen flex items-center justify-center text-muted-foreground">ກຳລັງໂຫລດ...</div>;
  if (state === 'no-auth') return <Navigate to="/admin/login" replace />;
  if (state === 'no-admin') return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">ບໍ່ມີສິດເຂົ້າເຖິງ</h1>
      <p className="text-muted-foreground max-w-md">ບັນຊີຂອງທ່ານຍັງບໍ່ມີສິດເປັນຜູ້ດູແລ. ກະລຸນາຕິດຕໍ່ຜູ້ດູແລລະບົບເພື່ອຮັບສິດ admin ໃນຖານຂໍ້ມູນ (user_roles).</p>
    </div>
  );
  return <>{children}</>;
};
