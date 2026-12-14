# Thuần & Mai — Thiệp cưới điện tử

Next.js App Router, TypeScript, Supabase PostgreSQL/Auth, CSS thuần. Font hệ thống iOS (-apple-system), Windows Segoe UI, Android Roboto. Không cần tải font riêng.

## 1. Supabase
1. Tạo project trên https://supabase.com/ (hoặc sử dụng project riêng đã có).
2. SQL Editor: chạy toàn bộ `supabase/schema.sql`.
3. Authentication > Users: tạo hai tài khoản email/mật khẩu cho Thuần và Mai, xác nhận email. Tắt public signup nếu không cần.
4. SQL Editor: cấp quyền bằng SQL sau, thay email thật:

```sql
insert into public.wedding_admins(user_id)
select id from auth.users
where email in ('email-thuan@example.com','email-mai@example.com')
on conflict do nothing;
```

5. Lấy Project URL, anon (legacy) key và service_role (legacy) key từ cấu hình API. Service role là bí mật, không đưa lên GitHub và không đặt tiền tố NEXT_PUBLIC.

## 2. Chạy local
Yêu cầu Node.js 22 và npm.

```bash
npm install
```

Copy `.env.example` thành `.env.local` (Windows PowerShell: `Copy-Item .env.example .env.local`), điền 3 biến Supabase. `NEXT_PUBLIC_SITE_URL` là tùy chọn; link thiệp sử dụng origin thực tế.

```bash
npm run dev
```

Mở http://localhost:3000/admin/login. Cấu hình ngày giờ cưới, địa chỉ, ảnh bìa, thông tin hai gia đình, album. Sau đó tạo khách mời, copy link riêng và mở thử trong cửa sổ ẩn danh. Không có ngày/giờ/ảnh cưới giả được lưu vào database.

## 3. GitHub + Vercel
- Tạo repository mới `thuanmai-wedding` (khuyến nghị private). Upload toàn bộ source trong thư mục project, bao gồm file ẩn `.gitignore` và `.env.example`, không upload `.env.local`.
- Vercel > Add New > Project > Import repository. Framework Next.js. Thêm 3 biến môi trường Supabase giống local. Deploy.
- Project > Settings > Domains: thêm `thuanmai.vercel.app` nếu khả dụng; nếu không, dùng `thuanmai-wedding.vercel.app`. Không đổi project cũ `nhinlaiminhdi` nếu muốn giữ nguyên website cũ.
- Khi có kết nối npm, chạy `npm run build` để xác nhận trước khi gửi thiệp thật. Commit package-lock.json được tạo sau npm install.

## 4. Flickr, Maps và nhạc
- Flickr: upload ảnh và thiết lập quyền xem phù hợp. Lấy URL file ảnh trực tiếp (ví dụ `https://live.staticflickr.com/...jpg`), không phải URL trang photo. Thêm từng ảnh trong Admin > Album ảnh, nhập thứ tự. Link album Flickr là tùy chọn để khách xem thêm. Bản này không gọi Flickr API để tự nhập toàn bộ album.
- Google Maps: Share > Copy link để điền link chỉ đường. Share > Embed a map, copy phần URL trong thuộc tính src của iframe (bắt đầu `https://www.google.com/maps/embed?`).
- Nhạc: URL HTTPS file âm thanh được phép sử dụng. Phát khi khách nhấn Mở thiệp nếu trình duyệt cho phép.
- Mọi ngày giờ nhập trong admin được hiểu là UTC+7 (Việt Nam).

## 5. Kiểm thử trước khi sử dụng
- Tạo hai khách, kiểm tra tên riêng và link khác nhau.
- Mở link trên iPhone/Android; kiểm tra dấu tiếng Việt, ảnh và bản đồ.
- Xác nhận tham dự với 2 người; mở lại admin để kiểm tra thống kê. Đổi thành không tham dự; kiểm tra số người về 0.
- Thử link sai và truy cập admin khi chưa đăng nhập; xuất CSV UTF-8 trong Excel.
- Link riêng là bearer token: ai có link đều có thể đổi RSVP của thiệp đó, vì khách không cần đăng nhập. Không đăng công khai link riêng. Link chung `/` không cho RSVP.
- Không gửi ảnh hoặc tài khoản thật nếu chưa kiểm tra quyền riêng tư Flickr.
- Dashboard tải lại khi refresh; không dùng realtime. CSV là file mở được bằng Excel, không phải XLSX.

## 6. Phạm vi kiểm tra
Source được đóng gói nhưng môi trường tạo file không hoàn tất npm install, nên chưa kiểm chứng build, kết nối Supabase thật hoặc giao diện Safari thực tế. Hãy hoàn tất kiểm thử ở trên trước khi phát hành.

## Ngôn ngữ thiệp cưới (v1.1)
- Bìa thiệp và nội dung có bộ chọn Tiếng Việt, English, 繁體中文, 简体中文. Mặc định tiếng Việt; lựa chọn được lưu trên trình duyệt.
- Các nhãn, phản hồi RSVP, ngày tháng và nội dung mặc định được dịch trong `lib/invitation-i18n.ts`.
- Tên riêng, tên gia đình, địa chỉ, chú thích ảnh và nội dung tùy chỉnh nhập từ Admin giữ nguyên như đã nhập. Admin vẫn dùng tiếng Việt.
- Không cần thay đổi database hoặc biến môi trường khi nâng cấp từ v1.0.
