# V2.9 — Sửa upload ảnh trên điện thoại

Baseline: thuanmai-wedding-baseline-20261216-105948.zip (16/12/2026).
Phạm vi: chỉ luồng upload ảnh, không thay đổi giao diện các trang thiệp, khách mời, RSVP, nhạc, slideshow hoặc dữ liệu hiện có.

## 1. Nguyên nhân

Một số trình duyệt iOS có thể giải mã WebP nhưng không hỗ trợ tạo WebP bằng Canvas.
V2.8 yêu cầu đúng MIME image/webp; nếu trình duyệt trả về PNG hoặc null thì dừng trước bước upload.
V2.9 ưu tiên WebP, nếu không tạo được cả hai bản thì tự tạo lại cả hai bằng JPEG. Phần mở rộng, MIME, signed upload, URL lưu DB và dọn file đều khớp định dạng thực tế.

## 2. Cách nâng cấp (từ baseline V2.8)

1. Sao lưu source. Trong Supabase > SQL Editor > New query, chạy toàn bộ file `supabase/upgrade-v2.9.sql`.
   SQL chỉ bổ sung JPEG vào danh sách MIME của bucket public `wedding-photos`; không thay đổi ảnh cũ, bảng, RPC, giới hạn file hoặc bucket ảnh gốc.
2. Giải nén ZIP vào `D:\thuanmai-wedding` và ghi đè file tương ứng. ZIP chứa toàn bộ source baseline + bản sửa, không có .env, node_modules, .next, ảnh/nhạc cá nhân hoặc cấu hình máy. Không xóa file/thư mục đang có.
   Nếu đã có chỉnh sửa sau baseline, chỉ copy 5 file code/SQL thay đổi liệt kê bên dưới.
3. `npm run build`, commit/push GitHub và đợi Vercel deploy. Không cần package hay biến môi trường mới.
4. Mở lại trang Admin trên điện thoại (đóng tab cũ để tải bản mới) và thử upload JPG/JPEG.
5. Với môi trường mới chưa từng chạy V2.8, chạy migration V2.8 trước rồi V2.9. Không chạy lại V2.8 sau V2.9 vì V2.8 sẽ đặt bucket công khai về chỉ chấp nhận WebP.

## 3. Nội dung sửa

- Hai bản ảnh tối ưu: preview cạnh dài 1200 px và display cạnh dài 2560 px, không phóng to ảnh nhỏ, tối đa 8 MiB/bản.
- Trình duyệt hỗ trợ tạo WebP vẫn dùng WebP. Nếu không hỗ trợ hoặc mã hóa WebP không thành công, chuyển cả hai bản sang JPEG.
- Ảnh gốc vẫn giữ nguyên byte trong bucket private nếu bật tùy chọn. Ảnh cũ, thumbnail, lightbox, slideshow, metadata, tải ảnh gốc vẫn dùng URL tương ứng đã lưu.
- Hủy upload/xóa ảnh Supabase dọn cả hai khả năng tên file WebP và JPEG. Không đụng ảnh Flickr/URL bên ngoài.
- Giữ nguyên giới hạn 30 MiB/ảnh, 80 megapixel, 300 ảnh và các loại file đầu vào JPG/JPEG, PNG, WebP. Chưa bổ sung HEIC/HEIF/RAW.
- JPEG không hỗ trợ nền trong suốt, nên ảnh PNG/WebP trong suốt khi fallback sẽ được đặt trên nền trắng ở hai bản hiển thị; ảnh gốc không thay đổi.

## 4. Kiểm thử trên điện thoại thật

- Upload nhiều ảnh JPG/JPEG cùng lúc (thử lại các ảnh gặp lỗi), có bật giữ ảnh gốc.
- Thử tắt giữ ảnh gốc; mở thiệp, preview, phóng to, chọn ảnh bìa và slideshow để kiểm tra cả hai chất lượng ảnh.
- Kiểm tra tải ảnh gốc, xóa ảnh thử (không phải ảnh bìa), upload trên desktop Chrome vẫn dùng WebP.
- Trong Supabase Storage, ảnh mới trên trình duyệt fallback có tên preview.jpg và display.jpg, MIME image/jpeg; ảnh WebP vẫn tên preview.webp/display.webp.
- Có thể kiểm tra cấu hình và URL bằng SQL:

```sql
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('wedding-photos','wedding-photo-originals');

select id, url, thumbnail_url, width, height
from public.wedding_photos
order by position,id;
```

## 5. File thay đổi

- app/admin/photos/prepare-image.ts
- app/admin/photos/photo-manager.tsx
- app/admin/photos/actions.ts
- lib/photo-media.ts
- supabase/upgrade-v2.9.sql (mới)
- UPGRADE-v2.9.md (hướng dẫn)

## 6. Kết quả kiểm tra trước khi phát hành

- npm ci: thành công.
- npm run typecheck: thành công.
- npm run build (Next.js 15.5.29 theo package-lock): thành công.
- Kiểm thử logic mô phỏng trình duyệt: WebP thành công, Safari trả PNG, WebP trả null, WebP ném lỗi, chỉ bản display WebP bị lỗi; tất cả tình huống fallback tạo JPEG đúng MIME, tỷ lệ và kích thước. Kiểm thử từ chối ảnh quá lớn, không phóng to ảnh nhỏ và giải phóng canvas/URL.
- Kiểm thử server action với Storage/DB mô phỏng: tên hai bản ảnh, signed upload, URL RPC, kiểm tra MIME, dọn file cho cả WebP/JPEG, mặc định tương thích WebP cũ, giữ/tắt ảnh gốc và kiểm tra quyền admin.
- Chưa chạy SQL hoặc upload trên Supabase production, chưa thử trực tiếp Safari/iPhone thật. Cần kiểm thử bước 4 sau deploy.
