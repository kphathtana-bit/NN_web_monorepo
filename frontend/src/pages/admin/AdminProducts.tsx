// React hooks: useEffect chạy side-effect, useState quản lý state, useRef giữ tham chiếu input file
import { useEffect, useRef, useState } from 'react';
// Icon từ lucide-react cho các nút
import { Plus, Pencil, Trash2, X, ImagePlus, Upload, Loader2 } from 'lucide-react';
// Các component UI shadcn
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// Client kết nối backend (Lovable Cloud)
import { supabase } from '@/integrations/supabase/client';
// Hàm format số tiền sang Kíp Lào
import { formatKip } from '@/lib/format';
// Danh sách danh mục + hàm lấy nhãn tiếng Lào theo slug
import { CATEGORY_OPTIONS, getCategoryLabel } from '@/lib/categories';
// Toast thông báo (sonner)
import { toast } from 'sonner';
// Kiểu dữ liệu Product dùng chung
import type { Product } from '@/components/ProductCard';

// Kiểu dữ liệu form chỉnh sửa / thêm sản phẩm
type Form = { id?: string; name: string; description: string; price: number; image_url: string; category: string; stock: number; featured: boolean; sku: string };
// Ảnh sản phẩm: có id nếu đã lưu DB, chưa có id nếu là ảnh mới thêm
type Img = { id?: string; url: string };
// Màu sản phẩm
type Color = { id?: string; name: string; hex: string };
// Kích cỡ
type Size = { id?: string; label: string };

// Giá trị mặc định khi mở form thêm mới
const empty: Form = { name: '', description: '', price: 0, image_url: '', category: '', stock: 0, featured: false, sku: '' };

// Hàm tạo UUID dự phòng khi chạy trên HTTP không có HTTPS (crypto.randomUUID sẽ bị undefined)
const getSafeUUID = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const AdminProducts = () => {
  // State danh sách sản phẩm hiển thị bảng
  const [products, setProducts] = useState<Product[]>([]);
  // State tìm kiếm theo tên hoặc mã SKU
  const [search, setSearch] = useState('');
  // State đóng/mở dialog
  const [open, setOpen] = useState(false);
  // State form, ảnh, màu, size đang chỉnh
  const [form, setForm] = useState<Form>(empty);
  const [imgs, setImgs] = useState<Img[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  // State input tạm cho URL ảnh / màu / size mới
  const [newImg, setNewImg] = useState('');
  const [newColor, setNewColor] = useState<Color>({ name: '', hex: '#000000' });
  const [newSize, setNewSize] = useState('');
  // State báo đang upload ảnh lên server
  const [uploading, setUploading] = useState(false);
  // Ref tới thẻ <input type="file"> ẩn để click thay cho người dùng
  const fileRef = useRef<HTMLInputElement>(null);

  // Hàm tải lại danh sách sản phẩm
  const load = () => supabase.from('products').select('*').order('created_at', { ascending: false }).then(({ data }) => setProducts((data as Product[]) || []));
  useEffect(() => { load(); }, []);

  // Reset toàn bộ form về rỗng
  const reset = () => { setForm(empty); setImgs([]); setColors([]); setSizes([]); setNewImg(''); setNewColor({ name: '', hex: '#000000' }); setNewSize(''); };

  // === Upload ảnh từ máy lên Lovable Cloud Storage ===
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;                 // không có file thì bỏ qua
    setUploading(true);                                       // bật trạng thái đang upload
    try {
      const uploaded: Img[] = [];                               // gom URL các ảnh upload thành công
      for (const file of Array.from(files)) {                   // duyệt từng file người dùng chọn
        // Kiểm tra dung lượng file (Giới hạn tối đa 5MB để tránh lag và timeout)
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`ໄຟລ໌ "${file.name}" ໃຫຍ່ເກີນໄປ (ຈຳກັດບໍ່ເກີນ 5MB)`);
          continue;
        }

        // Tạo tên file ngẫu nhiên để tránh trùng (giữ lại phần đuôi mở rộng một cách an toàn)
        const lastDot = file.name.lastIndexOf('.');
        const ext = lastDot !== -1 ? file.name.substring(lastDot + 1).toLowerCase() : 'jpg';
        const path = `${getSafeUUID()}.${ext}`;

        // Upload file vào bucket "product-images"
        const { error } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '3600', upsert: false });
        if (error) { 
          toast.error('ອັບໂຫລດບໍ່ສຳເລັດ: ' + error.message); 
          console.error('Upload error:', error);
          continue; 
        }
        // Lấy URL công khai của file vừa upload
        const { data } = supabase.storage.from('product-images').getPublicUrl(path);
        uploaded.push({ url: data.publicUrl });                 // thêm vào danh sách tạm
      }
      setImgs(prev => [...prev, ...uploaded]);                  // gộp vào state ảnh sản phẩm
      if (uploaded.length) toast.success(`ອັບໂຫລດ ${uploaded.length} ຮູບສຳເລັດ`);
    } catch (e: any) {
      toast.error('ມີຂໍ້ຜິດພາດໃນການອັບໂຫລດ: ' + (e.message || e));
      console.error('File upload exception:', e);
    } finally {
      setUploading(false);                                      // tắt trạng thái upload
      if (fileRef.current) fileRef.current.value = '';          // reset input để chọn lại cùng file vẫn được
    }
  };

  const edit = async (p: Product) => {
    setForm({ id: p.id, name: p.name, description: p.description || '', price: Number(p.price), image_url: p.image_url || '', category: p.category || '', stock: (p as any).stock ?? 0, featured: !!p.featured, sku: (p as any).sku || '' });
    const [i, c, s] = await Promise.all([
      supabase.from('product_images').select('id,url').eq('product_id', p.id).order('sort_order'),
      supabase.from('product_colors').select('id,name,hex').eq('product_id', p.id),
      supabase.from('product_sizes').select('id,label').eq('product_id', p.id).order('created_at'),
    ]);
    setImgs((i.data as Img[]) || []);
    setColors((c.data as Color[]) || []);
    setSizes((s.data as Size[]) || []);
    setOpen(true);
  };

  const save = async () => {
    if (!form.name || form.price < 0) { toast.error('ຂໍ້ມູນບໍ່ຖືກຕ້ອງ'); return; }
    const payload = { name: form.name, description: form.description || null, price: form.price, image_url: form.image_url || (imgs[0]?.url ?? null), category: form.category || null, stock: form.stock, featured: form.featured, sku: form.sku || null };
    let productId = form.id;
    if (productId) {
      const { error } = await supabase.from('products').update(payload).eq('id', productId);
      if (error) { toast.error(error.message); return; }
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select().single();
      if (error || !data) { toast.error(error?.message || 'lỗi'); return; }
      productId = data.id;
    }

    // Sync images: delete removed, insert new
    const existImgs = await supabase.from('product_images').select('id').eq('product_id', productId);
    const keepIds = imgs.filter(i => i.id).map(i => i.id);
    const toDel = ((existImgs.data as { id: string }[]) || []).filter(r => !keepIds.includes(r.id)).map(r => r.id);
    if (toDel.length) await supabase.from('product_images').delete().in('id', toDel);
    const newImgs = imgs.filter(i => !i.id).map((i, idx) => ({ product_id: productId!, url: i.url, sort_order: idx }));
    if (newImgs.length) await supabase.from('product_images').insert(newImgs);

    // Sync colors
    const existColors = await supabase.from('product_colors').select('id').eq('product_id', productId);
    const keepC = colors.filter(c => c.id).map(c => c.id);
    const delC = ((existColors.data as { id: string }[]) || []).filter(r => !keepC.includes(r.id)).map(r => r.id);
    if (delC.length) await supabase.from('product_colors').delete().in('id', delC);
    const newC = colors.filter(c => !c.id).map(c => ({ product_id: productId!, name: c.name, hex: c.hex }));
    if (newC.length) await supabase.from('product_colors').insert(newC);

    // Sync sizes
    const existSizes = await supabase.from('product_sizes').select('id').eq('product_id', productId);
    const keepS = sizes.filter(s => s.id).map(s => s.id);
    const delS = ((existSizes.data as { id: string }[]) || []).filter(r => !keepS.includes(r.id)).map(r => r.id);
    if (delS.length) await supabase.from('product_sizes').delete().in('id', delS);
    const newS = sizes.filter(s => !s.id).map(s => ({ product_id: productId!, label: s.label }));
    if (newS.length) await supabase.from('product_sizes').insert(newS);

    toast.success('ບັນທຶກສຳເລັດ');
    setOpen(false);
    reset();
    load();
  };

  const del = async (id: string) => {
    if (!confirm('ລົບສິນຄ້ານີ້?')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) toast.error(error.message); else { toast.success('ລົບແລ້ວ'); load(); }
  };

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    const nameMatch = p.name.toLowerCase().includes(q);
    const skuMatch = ((p as any).sku || '').toLowerCase().includes(q);
    return nameMatch || skuMatch;
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">ຈັດການສິນຄ້າ</h1>
          <p className="text-muted-foreground">{filtered.length} / {products.length} ລາຍການ</p>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Input 
            placeholder="ຄົ້ນຫາຊື່ ຫຼື ລະຫັດ SKU..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="max-w-xs bg-card"
          />
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
            <DialogTrigger asChild><Button onClick={reset} className="gradient-primary text-primary-foreground border-0 shadow-soft shrink-0"><Plus className="h-4 w-4 mr-1.5" />ເພີ່ມສິນຄ້າ</Button></DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>{form.id ? 'ແກ້ໄຂ' : 'ເພີ່ມ'}ສິນຄ້າ</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2"><Label>ຊື່ສິນຄ້າ</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
                  <div><Label>ລະຫັດສິນຄ້າ (SKU)</Label><Input placeholder="vd: A001" value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} /></div>
                </div>
                <div><Label>ຄຳອະທິບາຍ</Label><Textarea rows={3} value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>ລາຄາຂາຍ (₭)</Label>
                    <Input 
                      type="number" 
                      step="1000" 
                      placeholder="ລາຄາຂາຍຫຼຸດແລ້ວ" 
                      value={form.price === 0 ? '' : form.price} 
                      onChange={e => {
                        const val = e.target.value === '' ? 0 : Number(e.target.value);
                        setForm({...form, price: val});
                      }} 
                    />
                  </div>
                  <div>
                    <Label>ລາຄາປົกກະຕິ (₭) — ຖ້າມີ</Label>
                    <Input 
                      type="number" 
                      step="1000" 
                      placeholder="ລາຄາເດີມກ່ອນຫຼຸດ" 
                      value={form.stock === 0 ? '' : form.stock} 
                      onChange={e => {
                        const val = e.target.value === '' ? 0 : Number(e.target.value);
                        setForm({...form, stock: val});
                      }} 
                    />
                  </div>
                </div>
                <div>
                  <Label>ໝວດໝູ່</Label>
                  <Select value={form.category || undefined} onValueChange={(v) => setForm({...form, category: v})}>
                    <SelectTrigger><SelectValue placeholder="ເລືອກໝວດໝູ່ສິນຄ້າ" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CATEGORY_OPTIONS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={e => setForm({...form, featured: e.target.checked})} />ສິນຄ້າປັກມຸດ📌</label>

                {/* Khu vực ảnh: vừa upload từ máy, vừa dán URL ngoài */}
                <div className="border-t pt-4">
                  <Label className="flex items-center gap-2"><ImagePlus className="h-4 w-4"/>ฮູບພາບ ({imgs.length})</Label>

                  {/* Input file ẨN — bấm nút bên dưới để mở hộp thoại chọn ảnh */}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"        /* chỉ cho chọn ảnh */
                    multiple                 /* cho phép chọn nhiều ảnh cùng lúc */
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files)}
                  />

                  {/* Nút lớn để upload ảnh từ máy */}
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-2 h-20 border-dashed flex flex-col gap-1"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}   /* click ảo lên input file ẩn */
                  >
                    {uploading ? (
                      <><Loader2 className="h-5 w-5 animate-spin" /><span className="text-xs">ກຳລັງອັບໂຫລດ...</span></>
                    ) : (
                      <><Upload className="h-5 w-5" /><span className="text-xs">ອັບໂຫລດຮູບຈາກເຄື່ອງ (ເລືອກໄດ້ຫຼາຍຮູບ)</span></>
                    )}
                  </Button>

                  {/* Hoặc dán URL ảnh từ trên mạng */}
                  <div className="flex gap-2 mt-2">
                    <Input placeholder="ຫຼື ວາງ URL ຮູບພາບ" value={newImg} onChange={e => setNewImg(e.target.value)} />
                    <Button type="button" variant="secondary" onClick={() => { if (newImg.trim()) { setImgs([...imgs, { url: newImg.trim() }]); setNewImg(''); }}}>ເພີ່ມ</Button>
                  </div>

                  {/* Lưới preview các ảnh đã thêm */}
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {imgs.map((im, i) => (
                      <div key={i} className="relative group">
                        <img src={im.url} className="aspect-square rounded-lg object-cover w-full border" alt=""/>
                        <button type="button" onClick={() => setImgs(imgs.filter((_, x) => x !== i))} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100"><X className="h-3 w-3"/></button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Colors */}
                <div className="border-t pt-4">
                  <Label>ສີ ({colors.length}) — ບໍ່ບັງຄັບ</Label>
                  <div className="flex gap-2 mt-2">
                    <Input placeholder="ຊື່ສີ (vd: ດຳ)" value={newColor.name} onChange={e => setNewColor({...newColor, name: e.target.value})} />
                    <input type="color" value={newColor.hex} onChange={e => setNewColor({...newColor, hex: e.target.value})} className="h-10 w-14 rounded border" />
                    <Button type="button" onClick={() => { if (newColor.name.trim()) { setColors([...colors, { ...newColor, name: newColor.name.trim() }]); setNewColor({ name: '', hex: '#000000' }); }}}>ເພີ່ມ</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {colors.map((c, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-secondary px-2 py-1 rounded-full text-sm">
                        <span className="h-4 w-4 rounded-full border" style={{ backgroundColor: c.hex }}/>
                        {c.name}
                        <button type="button" onClick={() => setColors(colors.filter((_,x) => x !== i))}><X className="h-3 w-3"/></button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sizes */}
                <div className="border-t pt-4">
                  <Label>ຂະໜາດ ({sizes.length}) — ບໍ່ບັງຄັບ</Label>
                  <div className="flex gap-2 mt-2">
                    <Input placeholder="vd: M, L, XL" value={newSize} onChange={e => setNewSize(e.target.value)} />
                    <Button type="button" onClick={() => { if (newSize.trim()) { setSizes([...sizes, { label: newSize.trim() }]); setNewSize(''); }}}>ເພີ່ມ</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {sizes.map((s, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-secondary px-3 py-1 rounded-full text-sm">
                        {s.label}
                        <button type="button" onClick={() => setSizes(sizes.filter((_,x) => x !== i))}><X className="h-3 w-3"/></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter><Button onClick={save}>ບັນທຶກ</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card border rounded-2xl overflow-x-auto shadow-soft">
        <table className="w-full text-sm min-w-[600px]">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="p-4 w-20">ຮູບ</th>
              <th className="p-4">ຊື່</th>
              <th className="p-4">ລະຫັດ SKU</th>
              <th className="p-4">ໝວດ</th>
              <th className="p-4">ລາຄາຂາຍ</th>
              <th className="p-4">ລາຄາປົກກະຕິ</th>
              <th className="p-4 text-right">ການກະທຳ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="border-t hover:bg-muted/30 transition-smooth">
                <td className="p-4">{p.image_url && <img src={p.image_url} className="h-12 w-12 rounded-lg object-cover" alt="" />}</td>
                <td className="p-4 font-semibold">{p.name}</td>
                <td className="p-4"><span className="px-2 py-0.5 bg-secondary border text-secondary-foreground rounded text-xs font-mono">{p.sku || <span className="text-muted-foreground/45 italic">ບໍ່ມີ</span>}</span></td>
                <td className="p-4 text-muted-foreground">{getCategoryLabel(p.category)}</td>
                <td className="p-4 font-medium text-red-600">{formatKip(p.price)}</td>
                <td className="p-4 text-muted-foreground line-through">{(p as any).stock ? formatKip((p as any).stock) : '—'}</td>
                <td className="p-4 text-right space-x-1">
                  <Button size="icon" variant="ghost" onClick={() => edit(p)} className="hover:bg-primary/10 hover:text-primary rounded-full transition-smooth"><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => del(p.id)} className="hover:bg-destructive/10 hover:text-destructive rounded-full transition-smooth"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default AdminProducts;
