begin;
alter table public.wedding_settings
 add column if not exists groom_qr_url text not null default '',
 add column if not exists bride_qr_url text not null default '',
 add column if not exists groom_bank_info text not null default '',
 add column if not exists bride_bank_info text not null default '';
create table if not exists public.wedding_wishes (
 id uuid primary key default gen_random_uuid(),
 guest_id uuid not null unique references public.wedding_guests(id) on delete cascade,
 display_name text not null,
 message text not null check(char_length(message) between 1 and 500),
 created_at timestamptz not null default now()
);
alter table public.wedding_wishes enable row level security;
revoke all on public.wedding_wishes from public,anon,authenticated;
grant select,insert,update,delete on public.wedding_wishes to service_role;
commit;
