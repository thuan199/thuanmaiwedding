begin;
alter table public.wedding_guests
  add column if not exists guest_group text not null default '' check (guest_group in ('', 'Bạn bè', 'Đồng nghiệp', 'Họ hàng', 'Hàng xóm', 'Khác')),
  add column if not exists guest_note text not null default '' check (char_length(guest_note) <= 500),
  add column if not exists sent_at timestamptz;
commit;
