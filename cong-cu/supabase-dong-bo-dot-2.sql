-- Đồng bộ app Học & dạy, ĐỢT 2: kho tệp cho ảnh lớn và ghi âm, thanh dung lượng, lịch sử 30 ngày.
-- Chạy MỘT LẦN trong Supabase → SQL Editor → dán toàn bộ → Run. Chạy lại nhiều lần cũng không sao, không mất dữ liệu.
-- Cần đã chạy tệp đợt 1 (supabase-dong-bo.sql). Không đụng tới bảng hay tệp nào của Sổ tay online.

-- 1) Kho tệp riêng của app học, tên "apphoc". Kín (không ai mở được bằng link), mỗi tệp tối đa 50 MB.
insert into storage.buckets (id, name, public, file_size_limit)
values ('apphoc', 'apphoc', false, 52428800)
on conflict (id) do nothing;

-- 2) Khoá kho tệp: phải đăng nhập, email nằm trong apphoc_chu, và chỉ chạm được tệp trong thư mục mang mã tài khoản của chính mình.
drop policy if exists apphoc_tep_doc on storage.objects;
create policy apphoc_tep_doc on storage.objects for select to authenticated
  using (bucket_id = 'apphoc' and (storage.foldername(name))[1] = (select auth.uid())::text and public.apphoc_duoc_phep());
drop policy if exists apphoc_tep_them on storage.objects;
create policy apphoc_tep_them on storage.objects for insert to authenticated
  with check (bucket_id = 'apphoc' and (storage.foldername(name))[1] = (select auth.uid())::text and public.apphoc_duoc_phep());
drop policy if exists apphoc_tep_xoa on storage.objects;
create policy apphoc_tep_xoa on storage.objects for delete to authenticated
  using (bucket_id = 'apphoc' and (storage.foldername(name))[1] = (select auth.uid())::text and public.apphoc_duoc_phep());

-- 3) Lịch sử 30 ngày: bản cũ của khoá và bước mỗi khi bị sửa đè hoặc bị xoá.
create table if not exists apphoc_lich_su (
  so bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loai text not null check (loai in ('khoa', 'buoc')),
  id text not null,
  du_lieu jsonb not null,                      -- nội dung của bản cũ
  luc_may bigint not null default 0,           -- lúc bản cũ được ghi (đồng hồ của máy đã ghi)
  nguon text not null default 'kho',           -- kho: bị thay trên kho · may: bản của một máy thua bản mới hơn · lay-lai: cất trước khi lấy lại
  luu_luc timestamptz not null default now()   -- lúc cất vào lịch sử
);
create index if not exists apphoc_lich_su_moi on apphoc_lich_su (user_id, luu_luc desc);
create index if not exists apphoc_lich_su_muc on apphoc_lich_su (user_id, loai, id, luu_luc desc);
alter table apphoc_lich_su enable row level security;

drop policy if exists apphoc_lich_su_doc on apphoc_lich_su;
create policy apphoc_lich_su_doc on apphoc_lich_su for select to authenticated
  using (user_id = (select auth.uid()) and apphoc_duoc_phep());
drop policy if exists apphoc_lich_su_them on apphoc_lich_su;
create policy apphoc_lich_su_them on apphoc_lich_su for insert to authenticated
  with check (user_id = (select auth.uid()) and apphoc_duoc_phep());

-- Bản nào giống hệt bản vừa cất thì không cất nữa; mỗi lần cất thì dọn luôn bản quá 30 ngày.
create or replace function apphoc_lich_su_gon() returns trigger
language plpgsql security definer set search_path = public as $$
declare cuoi jsonb;
begin
  select du_lieu into cuoi from apphoc_lich_su
    where user_id = new.user_id and loai = new.loai and id = new.id
    order by luu_luc desc, so desc limit 1;
  if cuoi is not null and cuoi = new.du_lieu then return null; end if;
  delete from apphoc_lich_su where user_id = new.user_id and luu_luc < now() - interval '30 days';
  new.luu_luc := clock_timestamp();
  return new;
end $$;
drop trigger if exists apphoc_lich_su_gon on apphoc_lich_su;
create trigger apphoc_lich_su_gon before insert on apphoc_lich_su
  for each row execute function apphoc_lich_su_gon();

-- Mỗi khi một khoá / bước trên kho bị thay hoặc bị xoá thì cất bản cũ.
-- Đang gõ liên tục (bản cũ mới lên kho chưa tới 2 phút) thì 10 phút mới cất một bản, khỏi đầy kho.
create or replace function apphoc_giu_ban_cu() returns trigger
language plpgsql security definer set search_path = public as $$
declare gan timestamptz;
begin
  if old.loai not in ('khoa', 'buoc') or old.du_lieu is null or old.du_lieu is not distinct from new.du_lieu then
    return null;
  end if;
  if new.du_lieu is not null and old.sua_luc > now() - interval '2 minutes' then
    select max(luu_luc) into gan from apphoc_lich_su
      where user_id = old.user_id and loai = old.loai and id = old.id;
    if gan is not null and gan > now() - interval '10 minutes' then return null; end if;
  end if;
  insert into apphoc_lich_su (user_id, loai, id, du_lieu, luc_may, nguon)
    values (old.user_id, old.loai, old.id, old.du_lieu, old.luc_may, 'kho');
  return null;
end $$;
drop trigger if exists apphoc_muc_ban_cu on apphoc_muc;
create trigger apphoc_muc_ban_cu after update on apphoc_muc
  for each row execute function apphoc_giu_ban_cu();

-- 4) Dung lượng đã dùng, hiện thành thanh trong menu nút logo.
--    kho_byte đếm mọi tệp trong dự án này (mức 1 GB miễn phí tính chung cả dự án), tep_byte là riêng của app học.
create or replace function apphoc_dung_luong() returns json
language sql stable security definer set search_path = public as $$
  select case when not apphoc_duoc_phep() then null else json_build_object(
    'byte', (select coalesce(sum(pg_column_size(du_lieu)), 0) from apphoc_muc where user_id = auth.uid())
          + (select coalesce(sum(pg_column_size(du_lieu)), 0) from apphoc_lich_su where user_id = auth.uid()),
    'anh', (select count(*) from apphoc_muc where user_id = auth.uid() and loai = 'anh' and not xoa),
    'tep_so', (select count(*) from storage.objects
               where bucket_id = 'apphoc' and (storage.foldername(name))[1] = auth.uid()::text),
    'tep_byte', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects
                 where bucket_id = 'apphoc' and (storage.foldername(name))[1] = auth.uid()::text),
    'kho_byte', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'lich_su', (select count(*) from apphoc_lich_su where user_id = auth.uid())
  ) end;
$$;

-- 5) Quyền: người chưa đăng nhập không được gì; người đã đăng nhập chỉ đọc và thêm lịch sử (không sửa, không xoá).
revoke all on apphoc_lich_su from anon, authenticated;
grant select, insert on apphoc_lich_su to authenticated;
grant all on apphoc_lich_su to service_role;
revoke all on function apphoc_dung_luong() from public, anon;
grant execute on function apphoc_dung_luong() to authenticated;
revoke all on function apphoc_giu_ban_cu() from public, anon, authenticated;
revoke all on function apphoc_lich_su_gon() from public, anon, authenticated;

-- 6) Kiểm tra. Kết quả đúng là MỘT dòng: kho_tep = 1, khoa_kho_tep = 3, bang_lich_su = 1, bang_chua_khoa để trống.
--    Nếu bang_chua_khoa có tên bảng nào thì chụp lại gửi mình.
select
  (select count(*) from storage.buckets where id = 'apphoc' and not public) as kho_tep,
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'apphoc_tep_%') as khoa_kho_tep,
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'apphoc_lich_su' and c.relrowsecurity) as bang_lich_su,
  (select string_agg(c.relname, ', ') from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) as bang_chua_khoa;
