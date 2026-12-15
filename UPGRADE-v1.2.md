# Thuần & Mai Wedding – nâng cấp v1.2

1. Sao lưu source hiện tại hoặc commit Git trước khi cập nhật.
2. Supabase > SQL Editor: chạy toàn bộ `supabase/upgrade-v1.2.sql` trên project `thuanmai`. Migration chỉ thêm 4 cột, bảng lời chúc và quyền service_role, không xóa dữ liệu.
3. Giải nén patch vào `D:\thuanmai-wedding`, ghi đè đúng các file có trong patch. Không ghi đè `lib/db.ts`, `.env.local`, `package.json` hay lockfile. Không cần npm install.
4. Admin > Thông tin cưới: nhập URL HTTPS ảnh QR thật và thông tin ngân hàng cho chú rể/cô dâu (tùy chọn). Có thể dùng URL ảnh Flickr trực tiếp. QR và thông tin này sẽ hiển thị công khai trên thiệp, chỉ dùng thông tin muốn chia sẻ. Kiểm tra mã bằng ứng dụng ngân hàng trước khi gửi thiệp.
5. Chạy `npm run dev`, kiểm tra thiệp riêng và thiệp chung. Great Vibes tải qua Google Fonts lúc mở web; font dự phòng nếu mạng chặn. Các nội dung khác vẫn dùng font hệ thống. Lịch âm tính theo UTC+7. Nút thêm lịch tải file ICS; tùy thiết bị, mở file bằng ứng dụng lịch rồi xác nhận lưu. Chỉ dùng giờ bắt đầu tiệc, không tự đặt giờ kết thúc.
6. Sổ lưu bút: tất cả khách truy cập có thể đọc (tải 100 lời chúc đầu, có nút tải thêm, tối đa 1000). Chỉ khách có link riêng mới gửi; tên trên thiệp được dùng tự động; mỗi thiệp có một lời chúc, gửi lại cập nhật. Khách được thông báo tên và lời chúc công khai. Admin có tab Sổ lưu bút để xóa nội dung. Trạng thái RSVP không thay đổi khi gửi lời chúc.
7. Chạy `npm run build` thành công trước khi `git add .`, `git status`, `git commit -m "Add wedding calendar, guestbook and gifts"`, `git push origin main`. Kiểm tra Vercel Ready và kiểm thử trên iPhone/Android.

Đã kiểm tra cú pháp TypeScript và một số ngày âm mẫu (27/12/2026 = 19/11/2026, Tết 2026 = 17/02/2026). Chưa chạy npm build đầy đủ, chưa thử Supabase thật, chưa kiểm thử iPhone/Android. Bản cập nhật giữ nguyên màu hồng và Album Coverflow; dựa trên bản v1.1 và patch album đã gửi trước đó, không chứa sửa đổi local khác nếu có.
