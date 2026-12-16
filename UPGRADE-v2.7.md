# V2.7 – Quản lý nhạc nền (Thuần & Mai)

Bản vá dựa trên baseline ngày 16/12/2026 và các bản vá V2.4, V2.5, V2.6, V2.6.1, V2.6.2.
Chỉ chứa file thay đổi hoặc bổ sung, không chứa ảnh, MP3, .env, node_modules, .next, package-lock.json.

## Cài đặt

1. Sao lưu project hiện tại. Trong Supabase > SQL Editor > New query, mở và chạy toàn bộ file `supabase/upgrade-v2.7.sql`. Script thêm hai cột và một bucket Storage, không xóa playlist cũ.
2. Giải nén bản vá, copy toàn bộ file vào thư mục `D:\thuanmai-wedding`, ghi đè các file tương ứng. Không xóa file không có trong bản vá. Nếu đã chỉnh riêng một file kể từ V2.6.2, hãy so sánh và hợp nhất trước khi ghi đè.
3. Trong PowerShell:
   ```powershell
   cd D:\thuanmai-wedding
   npm run build
   npm run dev
   ```
   Không cần thư viện mới. Dùng các biến môi trường Supabase đang có.
4. Mở http://localhost:3000/admin, đăng nhập và chọn **Nhạc nền**.
5. Thử tải file MP3, đổi tên, sắp xếp, nghe thử và xóa (có xác nhận). Mở lại thiệp nhà trai, nhà gái và /slideshow để thử playlist mới.
6. Khi kiểm tra OK, commit và push GitHub. Vercel deploy lần này; các lần sau thêm, đổi tên, sắp xếp, xóa bài nhạc đều thao tác trực tiếp trong admin, không cần deploy.

## Hành vi

- Cả hai tài khoản admin có quyền quản lý playlist chung, dùng trên cả hai thiệp và /slideshow. Trình chiếu vẫn có nút bật/tắt nhạc.
- Chọn một hoặc nhiều file MP3 (tối đa 15 MiB mỗi file, 30 bài trong playlist), tải thẳng vào Supabase Storage. Tên tự lấy từ tên file, có thể đổi sau.
- Các bài cũ trong `wedding_settings.music_url` vẫn giữ nguyên. Tên cũ theo quy tắc hiện tại; tên tùy chỉnh lưu vào `music_titles`.
- Đưa lên/xuống, lưu tên và xóa đều cập nhật database ngay. Tránh ghi đè nếu hai admin thay đổi đồng thời.
- Xóa file do V2.7 tải lên: bỏ khỏi playlist rồi xóa object Storage. Nếu xóa object lỗi, giao diện báo để quản trị viên xử lý. Bài cũ trong public/music hoặc từ URL ngoài chỉ bị loại khỏi playlist, không sửa/xóa source.
- Nếu tải lên thành công nhưng chưa ghi được playlist, trang cung cấp nút Thử lưu lại. Nếu đóng trang giữa quá trình tải, có thể có file rời trong Storage; quản trị viên có thể kiểm tra bucket thủ công.
- Bucket `wedding-music` là public để khách nghe nhạc; tải lên chỉ qua signed upload URL do server cấp sau khi kiểm tra quyền admin. Không công khai service-role key, không cấp policy ghi cho anon/authenticated. Không tạo policy ghi rộng cho bucket này.
- Dung lượng và lưu lượng tải nhạc tính vào Supabase. Chỉ sử dụng file nhạc có quyền chia sẻ. Nếu upload lỗi, kiểm tra giới hạn Storage toàn dự án (ít nhất 15 MiB) và quyền/SQL.
- Các trình duyệt có thể yêu cầu người dùng nhấn mở thiệp hoặc bật nhạc; nhạc không tự phát nếu chưa có tương tác. Trình chiếu vẫn dùng thứ tự playlist, không xáo trộn bài hát.

## Kiểm tra migration

Trong Supabase SQL Editor:
```sql
select id, music_url, music_titles, music_revision
from public.wedding_settings where id = 1;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'wedding-music';
```

URL admin: /admin/music.
