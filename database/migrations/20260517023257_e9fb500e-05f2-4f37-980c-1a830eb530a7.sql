-- Tạo bucket công khai chứa ảnh sản phẩm
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Mọi người đều xem được ảnh
create policy "Public read product-images"
on storage.objects for select
using (bucket_id = 'product-images');

-- Chỉ admin được upload (kiểm tra trực tiếp trong bảng user_roles)
create policy "Admin upload product-images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);

-- Chỉ admin được cập nhật
create policy "Admin update product-images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);

-- Chỉ admin được xoá
create policy "Admin delete product-images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
);
