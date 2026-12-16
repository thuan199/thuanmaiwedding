-- V2.7: quản lý nhạc trực tiếp từ trang admin.
-- Chạy một lần trong Supabase > SQL Editor. Có thể chạy lại an toàn.
begin;

alter table public.wedding_settings
  add column if not exists music_titles jsonb not null default '{}'::jsonb,
  add column if not exists music_revision integer not null default 0;

-- Giữ nguyên music_url và toàn bộ bài hát hiện có.
-- Public chỉ để khách nghe; không cấp quyền upload/xóa cho anon/authenticated.
-- Server chỉ cấp signed upload URL sau khi kiểm tra wedding_admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wedding-music', 'wedding-music', true, 15728640, array['audio/mpeg'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

commit;
