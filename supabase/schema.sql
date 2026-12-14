-- Run once in Supabase SQL Editor. All tables are private by default.
create table if not exists public.wedding_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.wedding_settings(id integer primary key check(id=1), groom text not null default 'Thuần', bride text not null default 'Mai', groom_family text not null default '', bride_family text not null default '', ceremony_title text not null default 'Lễ thành hôn', ceremony_time text not null default '', ceremony_address text not null default '', reception_time text not null default '', reception_address text not null default '', map_url text not null default '', map_embed_url text not null default '', cover_url text not null default '', album_url text not null default '', music_url text not null default '', message text not null default 'Sự hiện diện của quý khách là niềm vinh hạnh của gia đình chúng tôi.');
insert into public.wedding_settings(id) values(1) on conflict do nothing;
create table if not exists public.wedding_guests(id uuid primary key default gen_random_uuid(), guest_name text not null check(length(guest_name) between 1 and 150), token text not null unique, side text not null default 'both' check(side in ('groom','bride','both')), status text not null default 'pending' check(status in ('pending','yes','no')), attendees integer not null default 0 check(attendees between 0 and 20), first_opened_at timestamptz, responded_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.wedding_photos(id uuid primary key default gen_random_uuid(), url text not null, caption text not null default '', position integer not null default 0);
alter table public.wedding_admins enable row level security;
alter table public.wedding_settings enable row level security;
alter table public.wedding_guests enable row level security;
alter table public.wedding_photos enable row level security;
revoke all on public.wedding_admins,public.wedding_settings,public.wedding_guests,public.wedding_photos from anon,authenticated;
-- After creating the two users in Authentication > Users, run separately:
-- insert into public.wedding_admins(user_id) select id from auth.users where email in ('your-email@example.com','other-email@example.com') on conflict do nothing;
