import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { User, Lock, Mail, Phone, UserCheck, ShieldAlert } from 'lucide-react';

const Login = () => {
  const nav = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  // Kiểm tra nếu đã đăng nhập thì về trang chủ
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) nav('/');
    });
  }, [nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success('ເຂົ້າສູ່ລະບົບສຳເລັດ (Đăng nhập thành công!)');
        nav('/');
      } else {
        // Đăng ký tài khoản mới
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
            data: {
              full_name: fullName,
              phone: phone,
            }
          }
        });
        if (error) throw error;

        // Cố gắng tự lưu vào bảng profiles phòng trường hợp không có Trigger tự động ở database
        if (data?.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName,
            phone: phone
          });
        }

        toast.success('ລົງທະບຽນສຳເລັດ! ກະລຸນາກວດສອບອີເມວເພື່ອຢືນຢັນ. (Đăng ký thành công! Vui lòng kiểm tra email.)');
        setMode('login');
      }
    } catch (err: any) {
      toast.error(err.message || 'ເກີດຂໍ້ຜິດພາດ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <section className="flex-1 flex items-center justify-center container py-16 relative overflow-hidden">
        {/* Khối blur trang trí */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-primary/10 blur-3xl" aria-hidden />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-accent/10 blur-3xl" aria-hidden />

        <div className="w-full max-w-md bg-card/65 backdrop-blur-xl border rounded-3xl p-8 shadow-elevated space-y-6 relative z-10">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight">
              {mode === 'login' ? 'ເຂົ້າສູ່ລະບົບລູກຄ້າ' : 'ລົງທະບຽນລູກຄ້າ'}
            </h1>
            <p className="text-muted-foreground text-sm">
              {mode === 'login' ? 'ຍິນດີຕ້ອນຮັບກັບຄືນສູ່ N&N_studio' : 'ຮ່ວມເປັນສະມາຊິກເພື່ອຮັບສິດທິພິເສດ'}
            </p>
          </div>

          {/* Banner thông báo Đăng ký tự nguyện */}
          <div className="bg-secondary/40 border rounded-2xl p-4 flex gap-3 text-xs text-muted-foreground">
            <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <strong>ບໍ່ບັງຄັບລົງທະບຽນ:</strong> ທ່ານບໍ່ຈຳເປັນຕ້ອງມີບັນຊີກໍສາມາດເລືອກຊື້ ແລະ ຊຳລະເງິນໄດ້ເປັນປົກກະຕິ. ການລົງທະບຽນຈະຊ່ວຍໃຫ້ລະບົບຈື່ຈຳຂໍ້ມູນການຈັດສົ່ງຂອງທ່ານໃນຄັ້ງຕໍ່ໄປ.
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <>
                {/* Họ tên */}
                <div className="space-y-1.5">
                  <Label>ຊື່ ແລະ ນາມສະກຸນ (Họ tên)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      required
                      placeholder="ທ້າວ ສົມພອນ..."
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                {/* Số điện thoại */}
                <div className="space-y-1.5">
                  <Label>ເບີໂທລະສັບ (Số điện thoại)</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="tel"
                      required
                      placeholder="020 XXXXXXXX"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <Label>ອີເມວ (Email)</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Mật khẩu */}
            <div className="space-y-1.5">
              <Label>ລະຫັດຜ່ານ (Mật khẩu)</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-11 rounded-xl gradient-primary text-primary-foreground font-bold shadow-soft" disabled={loading}>
              {loading ? 'ກຳລັງດຳເນີນການ...' : (mode === 'login' ? 'ເຂົ້າສູ່ລະບົບ' : 'ລົງທະບຽນ')}
            </Button>
          </form>

          {/* Chuyển đổi mode */}
          <div className="text-center">
            <button
              type="button"
              className="text-sm text-muted-foreground hover:text-primary hover:underline transition-smooth"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            >
              {mode === 'login' 
                ? 'ຍັງບໍ່ມີບັນຊີບໍ? ລົງທະບຽນທີ່ນີ້' 
                : 'ມີບັນຊີແລ້ວບໍ? ເຂົ້າສູ່ລະບົບທີ່ນີ້'}
            </button>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default Login;
