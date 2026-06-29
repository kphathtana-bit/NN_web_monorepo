// Context "Sản phẩm yêu thích" — lưu vào localStorage để giữ giữa các phiên
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type Ctx = {
  ids: string[];                          // Mảng id sản phẩm yêu thích
  toggle: (id: string) => void;           // Thêm/xoá khỏi yêu thích
  has: (id: string) => boolean;           // Kiểm tra id có trong wishlist không
  clear: () => void;
};

const C = createContext<Ctx | null>(null);
const KEY = 'nn_wishlist_v1';             // Khoá localStorage

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  // Khởi tạo từ localStorage (nếu có)
  const [ids, setIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  });
  // Khi ids thay đổi → lưu lại localStorage
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ids)); }, [ids]);

  const toggle = (id: string) =>
    setIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const has = (id: string) => ids.includes(id);
  const clear = () => setIds([]);

  return <C.Provider value={{ ids, toggle, has, clear }}>{children}</C.Provider>;
};

// Hook tiện dụng
export const useWishlist = () => {
  const v = useContext(C);
  if (!v) throw new Error('useWishlist phải nằm trong WishlistProvider');
  return v;
};
