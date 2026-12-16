# V2.8 – Tối ưu ảnh & nhạc (Thuần & Mai)

Bản vá tích lũy V2.7 + V2.8, dựa trên baseline 16/12/2026 và các patch V2.4–V2.6.2.
Chỉ gồm file code thay đổi/bổ sung, không chứa nhạc, ảnh, .env, node_modules, .next.

## 1. Nâng cấp

1. Sao lưu project. Chạy **toàn bộ** `supabase/upgrade-v2.8.sql` trong Supabase > SQL Editor > New query > Run. SQL gồm V2.7, chạy lại được, không xóa dữ liệu/playlist/ảnh Flickr cũ.
2. Copy các file toàn bộ ZIP vào `D:\thuanmai-wedding`, ghi đè file tương ứng. Không xóa các file khác. Nếu đã chỉnh code riêng, so sánh trước khi ghi đè.
3. `npm run build`, sau đó `npm run dev`. Không cần npm package mới hoặc biến .env mới.
4. Vào Admin > Album ảnh, chọn một ảnh JPG hoặc PNG để test, giữ ảnh gốc. Kiểm tra ảnh bìa, carousel, phóng to, slideshow, tải ảnh gốc. Thử upload bài hát ở Admin > Nhạc nền.
5. Sau khi test ổn, push GitHub, chờ Vercel deploy. Từ đó upload nhạc/ảnh từ Admin không cần deploy.

## 2. Ảnh

- Chọn nhiều ảnh JPG/JPEG, PNG hoặc WebP từ máy tính. Không nhận HEIC/RAW; đổi sang JPG trước.
- Mỗi ảnh tối đa 30 MiB, 80 megapixel. Browser tự tạo 2 bản WebP (không phóng to ảnh nhỏ): cạnh dài 1200 px, chất lượng .85 để hiển thị album; cạnh dài 2560 px, .92 cho lightbox và màn hình trình chiếu. Giữ tỷ lệ ảnh; ảnh hiển thị có nén mất dữ liệu, không phải bản gốc.
- Tùy chọn **Giữ ảnh gốc** mặc định bật: original file được upload nguyên byte vào bucket private `wedding-photo-originals`, chỉ admin được cấp link tải tạm thời. Nếu tắt, giữ ảnh gốc tại máy/Flickr.
- Hai bản WebP lưu ở bucket public `wedding-photos`; khách có link có thể xem. Không upload ảnh nhạy cảm vào album public. Bản WebP từ Canvas thường không giữ EXIF/metadata gốc.
- Thay đổi caption, thứ tự, chọn ảnh bìa (và thumbnail chia sẻ), xóa ảnh. Không xóa ảnh đang là ảnh bìa; chọn ảnh bìa khác trước. Khi xóa ảnh upload mới, xóa cả bản gốc lưu trên Supabase nếu có, sau xác nhận.
- Ảnh cũ Flickr / URL HTTPS vẫn xem được; vẫn có tùy chọn thêm từ URL và link album Flickr. Không tự tải/migrate ảnh từ Flickr. Để chuyển ảnh cũ sang Supabase, tải từ nguồn gốc rồi upload, chỉ xóa mục URL cũ sau khi kiểm tra.
- Thiệp không tải cả album lúc mở: chỉ tối đa các card đang hiển thị sát viewport, và tự chạy khi album trong viewport. Ảnh bìa responsive dùng preview và WebP lớn khi cần. Lightbox chỉ tải ảnh hiện tại chất lượng cao. Trình chiếu tải ảnh hiện tại và tối đa lượt tiếp theo; dùng metadata tỷ lệ từ DB cho kiểu Adaptive. Ảnh ngoài Supabase không có bản nhẹ tự động.
- Dùng URL public CDN/SDK chuẩn, không sử dụng Image Transformations trả phí. Cache browser 1 ngày cho ảnh/nhạc mới, do object UUID không ghi đè. File công khai vừa xóa có thể còn ở cache đến khi hết hạn.
- Nếu đóng tab/mất mạng giữa upload, file chưa đăng ký có thể còn ở Storage; trang có nút thử lưu lại/hủy upload khi còn mở. Kiểm tra Storage để dọn file rời nếu cần.
- Bucket originals tối đa 30 MiB/file, public variants 8 MiB/file. Giới hạn album 300 mục, dung lượng thực phụ thuộc gói Supabase. Free có 1 GB Storage chung. Khuyến nghị chọn 30–60 ảnh đẹp để nhúng, Flickr giữ toàn bộ album dung lượng lớn. Nếu không đủ dung lượng và đã sao lưu gốc, bỏ chọn Giữ ảnh gốc cho các ảnh tiếp theo. Không có backup tự động khi xóa.

## 3. Nhạc

- Giữ nguyên chức năng V2.7. Chọn nhiều MP3, tự đặt tên, đổi tên/sắp xếp/xóa trên Admin; playlist dùng chung cả hai thiệp và slideshow.
- Nên dùng MP3 128–160 kbps. Bản nhạc tối ưu tách riêng được chuyển từ 5 file MP3 trong baseline 16/12; upload các file đó từ ổ máy, không copy vào source. Chỉ dùng nhạc bạn có quyền chia sẻ.
- Nếu có nhạc khác: có thể chạy `optimize-music.ps1` khi máy đã cài FFmpeg (script chỉ tạo bản mới ở thư mục khác, không ghi đè file gốc), hoặc dùng phần mềm chuyển MP3.
- Không tự đổi bitrate trong Admin, tránh tải thư viện mã hóa nặng trên web. Giới hạn MP3 vẫn 15 MiB, 30 bài.
- Sau khi tất cả bài cũ được thay bằng bản mới Supabase, thử thiệp/trình chiếu rồi xóa mục nhạc cũ khỏi playlist. Chỉ khi không còn URL /music hoặc URL Vercel /music/ đang dùng, mới xóa thư mục public/music khỏi repo và push; giữ bản gốc trên máy. Bản vá ZIP không tự xóa tài sản của bạn.

## 4. Kiểm tra SQL

```sql
select id, public, file_size_limit from storage.buckets
where id in ('wedding-music','wedding-photos','wedding-photo-originals');

select id, url, thumbnail_url, width, height, (original_path is not null) as has_original
from public.wedding_photos order by position,id;
```

V2.8 không thay đổi chính sách truy cập các table khách mời, RSVP, sổ lưu bút. Các thao tác upload và tải ảnh gốc kiểm tra quyền admin; không đưa service role key vào browser. Kiểm tra không có policy Storage cũ cấp quyền ghi/đọc private quá rộng. SQL/RPC cần test trên Supabase thật sau khi chạy migration.
