-- V2.8 bao gồm V2.7. Chạy một lần, không xóa dữ liệu/URL cũ.
begin;

alter table public.wedding_settings
  add column if not exists music_titles jsonb not null default '{}'::jsonb,
  add column if not exists music_revision integer not null default 0;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values
 ('wedding-music','wedding-music',true,15728640,array['audio/mpeg']),
 ('wedding-photos','wedding-photos',true,8388608,array['image/webp']),
 ('wedding-photo-originals','wedding-photo-originals',false,31457280,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

alter table public.wedding_photos
  add column if not exists thumbnail_url text,
  add column if not exists width integer,
  add column if not exists height integer,
  add column if not exists storage_folder text,
  add column if not exists original_path text,
  add column if not exists original_name text;

create index if not exists wedding_photos_position_idx on public.wedding_photos(position,id);

-- Service role only. Serialize appends to keep order and avoid exceeding album capacity.
create or replace function public.wedding_append_photo_v28(
 p_id uuid, p_url text, p_thumbnail text, p_width integer, p_height integer,
 p_folder text, p_original text, p_name text
) returns uuid language plpgsql set search_path=public as $$
declare next_position integer; existing_id uuid;
begin
 perform 1 from public.wedding_settings where id=1 for update;
 select id into existing_id from public.wedding_photos where id=p_id;
 if found then return existing_id; end if;
 if (select count(*) from public.wedding_photos)>=300 then raise exception 'Album full'; end if;
 select coalesce(max(position)+1,0) into next_position from public.wedding_photos;
 insert into public.wedding_photos(id,url,caption,position,thumbnail_url,width,height,storage_folder,original_path,original_name)
 values(p_id,p_url,'',next_position,p_thumbnail,p_width,p_height,p_folder,p_original,p_name);
 return p_id;
end $$;

-- Cover and delete share the same row lock. Do not delete an active cover.
create or replace function public.wedding_cover_photo_v28(p_id uuid)
returns boolean language plpgsql set search_path=public as $$
declare photo_url text;
begin
 perform 1 from public.wedding_settings where id=1 for update;
 select url into photo_url from public.wedding_photos where id=p_id;
 if not found then return false; end if;
 update public.wedding_settings set cover_url=photo_url where id=1;
 return true;
end $$;

create or replace function public.wedding_remove_photo_v28(p_id uuid)
returns jsonb language plpgsql set search_path=public as $$
declare cover text; row_data public.wedding_photos%rowtype;
begin
 select cover_url into cover from public.wedding_settings where id=1 for update;
 select * into row_data from public.wedding_photos where id=p_id for update;
 if not found then return jsonb_build_object('status','missing'); end if;
 if cover=row_data.url or cover=row_data.thumbnail_url then
   return jsonb_build_object('status','cover');
 end if;
 delete from public.wedding_photos where id=p_id;
 return jsonb_build_object('status','removed','folder',row_data.storage_folder,'original',row_data.original_path);
end $$;

revoke all on function public.wedding_append_photo_v28(uuid,text,text,integer,integer,text,text,text) from public,anon,authenticated;
revoke all on function public.wedding_cover_photo_v28(uuid) from public,anon,authenticated;
revoke all on function public.wedding_remove_photo_v28(uuid) from public,anon,authenticated;
grant execute on function public.wedding_append_photo_v28(uuid,text,text,integer,integer,text,text,text) to service_role;
grant execute on function public.wedding_cover_photo_v28(uuid) to service_role;
grant execute on function public.wedding_remove_photo_v28(uuid) to service_role;
-- Không tạo policy ghi public; server chỉ cấp signed upload cho admin.
commit;
