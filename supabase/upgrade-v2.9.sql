-- V2.9: upload ảnh trên iPhone/Safari. Chạy sau V2.8, không xóa ảnh hoặc thay đổi quyền truy cập.
begin;
do $$
begin
  update storage.buckets
     set allowed_mime_types = array['image/webp','image/jpeg']
   where id = 'wedding-photos';
  if not found then
    raise exception 'Chưa có bucket wedding-photos. Hãy chạy upgrade-v2.8.sql trước.';
  end if;
end $$;
commit;
