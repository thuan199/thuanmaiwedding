-- Thuần & Mai V2.0 — run in Supabase SQL Editor before deploying V2.
-- Review legacy guest classification before running: select side, count(*) from public.wedding_guests group by side;
-- Existing 'both' guests become groom; explicitly classified bride guests stay bride.
begin;

-- Ensure v1.2 columns exist, even if the older migration was not recorded.
alter table public.wedding_settings
  add column if not exists groom_qr_url text not null default '',
  add column if not exists bride_qr_url text not null default '',
  add column if not exists groom_bank_info text not null default '',
  add column if not exists bride_bank_info text not null default '';

-- Role is stored against the authenticated UUID, never supplied by the browser.
-- Unknown/ungrouped existing admins must be assigned explicitly; no implicit grant.
alter table public.wedding_admins add column if not exists role text;
alter table public.wedding_admins drop constraint if exists wedding_admins_role_v2_check;
alter table public.wedding_admins add constraint wedding_admins_role_v2_check
  check (role in ('GROOM', 'BRIDE'));
do $$
begin
  if not exists (select 1 from auth.users where lower(email) = 'thu2toite@gmail.com') then
    raise exception 'Groom account not found in Authentication; check the email before upgrading.';
  end if;
end $$;
insert into public.wedding_admins(user_id, role)
select id, 'GROOM' from auth.users where lower(email) = 'thu2toite@gmail.com'
on conflict (user_id) do update set role = excluded.role
where wedding_admins.role is null;

create table if not exists public.wedding_events (
  side text primary key check (side in ('groom', 'bride')),
  ceremony_title text not null default '',
  ceremony_time text not null default '',
  ceremony_address text not null default '',
  reception_time text not null default '',
  reception_address text not null default '',
  map_url text not null default '',
  map_embed_url text not null default '',
  message text not null default 'Sự hiện diện của quý khách là niềm vinh hạnh của gia đình chúng tôi.'
);
-- Preserve the original settings row; do not delete or overwrite old event columns.
insert into public.wedding_events(side, ceremony_title, ceremony_time, ceremony_address,
  reception_time, reception_address, map_url, map_embed_url, message)
select 'groom', ceremony_title, ceremony_time, ceremony_address,
  reception_time, reception_address, map_url, map_embed_url, message
from public.wedding_settings where id = 1
on conflict(side) do nothing;
insert into public.wedding_events(side, ceremony_title)
values ('bride', 'Lễ Vu Quy') on conflict(side) do nothing;

-- Keep IDs, invitation tokens, RSVP, and timestamps unchanged.
update public.wedding_guests set side = 'groom' where side = 'both';
alter table public.wedding_guests alter column side drop default;
alter table public.wedding_guests drop constraint if exists wedding_guests_side_v2_fkey;
alter table public.wedding_guests add constraint wedding_guests_side_v2_fkey
  foreign key (side) references public.wedding_events(side);
create index if not exists wedding_guests_side_created_idx on public.wedding_guests(side, created_at desc);

create table if not exists public.wedding_wishes (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid unique references public.wedding_guests(id) on delete cascade,
  display_name text not null,
  message text not null check(char_length(message) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.wedding_wishes alter column guest_id drop not null;
alter table public.wedding_wishes add column if not exists side text;
update public.wedding_wishes w set side = g.side
from public.wedding_guests g where w.guest_id = g.id and w.side is null;
-- Existing public wishes without an invitation are assigned to the legacy groom invitation.
update public.wedding_wishes set side = 'groom' where side is null;
alter table public.wedding_wishes alter column side set not null;
alter table public.wedding_wishes alter column side set default 'groom';
alter table public.wedding_wishes drop constraint if exists wedding_wishes_side_v2_fkey;
alter table public.wedding_wishes add constraint wedding_wishes_side_v2_fkey
  foreign key (side) references public.wedding_events(side);
create index if not exists wedding_wishes_side_created_idx on public.wedding_wishes(side, created_at desc);

create table if not exists public.wedding_wish_rate (
  sender text not null,
  created_at timestamptz not null default now()
);
create index if not exists wedding_wish_rate_time on public.wedding_wish_rate(created_at);

-- All private tables remain service-role only. Admin side is checked server-side.
alter table public.wedding_events enable row level security;
alter table public.wedding_admins enable row level security;
alter table public.wedding_settings enable row level security;
alter table public.wedding_guests enable row level security;
alter table public.wedding_photos enable row level security;
alter table public.wedding_wishes enable row level security;
alter table public.wedding_wish_rate enable row level security;
revoke all on public.wedding_events, public.wedding_admins, public.wedding_settings,
  public.wedding_guests, public.wedding_photos, public.wedding_wishes, public.wedding_wish_rate
  from public, anon, authenticated;
grant select, insert, update, delete on public.wedding_events, public.wedding_admins,
  public.wedding_settings, public.wedding_guests, public.wedding_photos, public.wedding_wishes,
  public.wedding_wish_rate to service_role;

create or replace function public.submit_wedding_wish_v2(
  p_guest_id uuid, p_name text, p_message text, p_side text
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  sender_key text;
  actual_side text;
  actual_name text;
begin
  if p_side is null or p_side not in ('groom', 'bride') or
     p_name is null or char_length(trim(p_name)) not between 1 and 150 or
     p_message is null or char_length(trim(p_message)) not between 1 and 500 then
    return false;
  end if;
  if p_guest_id is not null then
    select side, guest_name into actual_side, actual_name
    from public.wedding_guests where id = p_guest_id;
    if not found or actual_side is distinct from p_side then return false; end if;
  else
    actual_side := p_side;
    actual_name := trim(p_name);
  end if;
  sender_key := case when p_guest_id is null then 'public:' || lower(trim(actual_name))
                     else 'guest:' || p_guest_id::text end;
  -- Preserve v1.2.2 global rate limits and rate log.
  perform pg_catalog.pg_advisory_xact_lock(20261215, 122);
  delete from public.wedding_wish_rate where created_at < now() - interval '10 minutes';
  if (select count(*) from public.wedding_wish_rate where sender = sender_key) >= 3
     or (p_guest_id is null and (select count(*) from public.wedding_wish_rate where sender like 'public:%') >= 30) then
    return false;
  end if;
  insert into public.wedding_wish_rate(sender) values(sender_key);
  insert into public.wedding_wishes(guest_id, display_name, message, side)
  values(p_guest_id, actual_name, trim(p_message), actual_side)
  on conflict(guest_id) do update set message = excluded.message,
    display_name = excluded.display_name, side = excluded.side, created_at = now();
  return true;
end;
$$;
revoke all on function public.submit_wedding_wish_v2(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_wedding_wish_v2(uuid,text,text,text) to service_role;
-- Disable obsolete function if it exists (V2 calls the new function).
do $$ begin
  if pg_catalog.to_regprocedure('public.submit_wedding_wish(uuid,text,text)') is not null then
    execute 'revoke all on function public.submit_wedding_wish(uuid,text,text) from public, anon, authenticated, service_role';
  end if;
end $$;
commit;
