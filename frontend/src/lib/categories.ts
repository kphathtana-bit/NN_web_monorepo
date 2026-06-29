// Cây danh mục sản phẩm - tất cả label tiếng Lào
export type Category = { slug: string; label: string; emoji?: string; children?: Category[] };

export const CATEGORIES: Category[] = [
  {
    slug: 'seua', label: 'ເສື້ອ', emoji: '👕',
    children: [
      { slug: 'seua-sai', label: 'ເສື້ອຊາຍ', emoji: '👔' },
      { slug: 'seua-ying', label: 'ເສື້ອຍິງ', emoji: '👚' },
    ],
  },
  {
    slug: 'song', label: 'ໂສ້ງ', emoji: '👖',
    children: [
      { slug: 'song-sai', label: 'ໂສ້ງຊາຍ', emoji: '👖' },
      { slug: 'song-ying', label: 'ໂສ້ງຍິງ', emoji: '👖' },
    ],
  },
  { slug: 'sin', label: 'ສິ້ນ / ກະໂປ່ງ', emoji: '👗' },
  { slug: 'koep', label: 'ເກີບ', emoji: '👟' },
  { slug: 'case-phone', label: 'ເຄສໂທລະສັບ', emoji: '📱' },
  { slug: 'accessory', label: 'ເຄື່ອງປະດັບ', emoji: '💍' },
  { slug: 'bag', label: 'ກະເປົາ', emoji: '👜' },
  { slug: 'other', label: 'ອື່ນໆ', emoji: '✨' },
];

// Flat list cho dropdown admin (gồm cả sub-category)
export const CATEGORY_OPTIONS: { value: string; label: string }[] = (() => {
  const out: { value: string; label: string }[] = [];
  for (const c of CATEGORIES) {
    if (c.children) {
      for (const ch of c.children) out.push({ value: ch.slug, label: `${c.label} › ${ch.label}` });
    } else {
      out.push({ value: c.slug, label: c.label });
    }
  }
  return out;
})();

export const getCategoryLabel = (slug?: string | null) => {
  if (!slug) return '';
  for (const c of CATEGORIES) {
    if (c.slug === slug) return c.label;
    if (c.children) {
      const ch = c.children.find(x => x.slug === slug);
      if (ch) return ch.label;
    }
  }
  return slug;
};
