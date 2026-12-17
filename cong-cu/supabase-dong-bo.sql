-- Đồng bộ app Học & dạy (đợt 1). Chạy MỘT LẦN trong Supabase → SQL Editor → dán toàn bộ → Run.
-- Chạy lại nhiều lần cũng không sao, không mất dữ liệu. Không đụng tới bảng nào của Sổ tay online.
-- Tên bảng bắt đầu bằng apphoc_ để khỏi lẫn với các bảng hoc_ của web học tập.

-- 1) Danh sách email được phép đồng bộ (chỉ Nam). Không ai đọc được bảng này từ trang web.
create table if not exists apphoc_chu (
  email text primary key
);
alter table apphoc_chu enable row level security;

-- 2) Kho chung: mỗi khoá học, mỗi bước, mỗi ảnh nhỏ là một dòng.
create table if not exists apphoc_muc (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loai text not null check (loai in ('khoa', 'buoc', 'anh', 'meta', 'may')),
  id text not null,
  du_lieu jsonb,                               -- nội dung; null khi đã xoá
  xoa boolean not null default false,          -- đã xoá trên một máy, các máy khác xoá theo
  luc_may bigint not null default 0,           -- lúc sửa theo đồng hồ của máy (mili giây), bản sửa sau cùng được giữ
  sua_luc timestamptz not null default now(),  -- lúc kho nhận, máy khác dựa vào đây để kéo phần mới
  primary key (user_id, loai, id)
);
create index if not exists apphoc_muc_keo on apphoc_muc (user_id, sua_luc);
alter table apphoc_muc enable row level security;

create or replace function apphoc_dat_gio() returns trigger
language plpgsql as $$
begin
  new.sua_luc := clock_timestamp();
  return new;
end $$;
drop trigger if exists apphoc_muc_gio on apphoc_muc;
create trigger apphoc_muc_gio before insert or update on apphoc_muc
  for each row execute function apphoc_dat_gio();

-- 3) Khoá phía máy chủ: phải đăng nhập, email phải nằm trong apphoc_chu, và chỉ thấy dòng của chính mình.
create or replace function apphoc_duoc_phep() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from apphoc_chu
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists apphoc_muc_doc on apphoc_muc;
create policy apphoc_muc_doc on apphoc_muc for select to authenticated
  using (user_id = (select auth.uid()) and apphoc_duoc_phep());
drop policy if exists apphoc_muc_them on apphoc_muc;
create policy apphoc_muc_them on apphoc_muc for insert to authenticated
  with check (user_id = (select auth.uid()) and apphoc_duoc_phep());
drop policy if exists apphoc_muc_sua on apphoc_muc;
create policy apphoc_muc_sua on apphoc_muc for update to authenticated
  using (user_id = (select auth.uid()) and apphoc_duoc_phep())
  with check (user_id = (select auth.uid()) and apphoc_duoc_phep());

-- 4) Dung lượng đã dùng, hiện trong menu nút logo.
create or replace function apphoc_dung_luong() returns json
language sql stable as $$
  select json_build_object(
    'byte', coalesce(sum(pg_column_size(du_lieu)), 0),
    'anh', count(*) filter (where loai = 'anh' and not xoa)
  )
  from apphoc_muc where user_id = auth.uid();
$$;

-- 5) Quyền: người chưa đăng nhập không được gì; người đã đăng nhập chỉ đọc, thêm, sửa (không xoá hẳn).
revoke all on apphoc_chu, apphoc_muc from anon, authenticated;
grant select, insert, update on apphoc_muc to authenticated;
grant all on apphoc_chu, apphoc_muc to service_role;
revoke all on function apphoc_duoc_phep() from public, anon;
revoke all on function apphoc_dung_luong() from public, anon;
grant execute on function apphoc_duoc_phep() to authenticated;
grant execute on function apphoc_dung_luong() to authenticated;

-- 6) Email của Nam. SỬA dòng dưới thành đúng email Nam sẽ dùng để đăng nhập rồi mới Run.
insert into apphoc_chu (email) values ('EMAIL-CUA-NAM@gmail.com')
  on conflict do nothing;

-- 7) Kiểm tra an toàn: liệt kê bảng nào trong dự án CHƯA bật khoá (RLS).
-- Kết quả đúng là "Success. No rows returned". Nếu hiện ra tên bảng nào thì gửi lại cho mình trước khi dùng khoá công khai.
select c.relname as bang_chua_khoa
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
order by 1;
