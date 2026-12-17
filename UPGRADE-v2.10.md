# V2.10 — Sắp xếp menu quản trị

Baseline: V2.9 (thuanmai-wedding-v2.9-mobile-upload-fix.zip, 17/12/2026).

## Thay đổi

- Menu dùng lưới 2 cột, 4 hàng dưới 720px; 4 cột, 2 hàng từ 720px.
- Tất cả ô có cùng chiều rộng và chiều cao, tối thiểu 46px; chữ có thể xuống dòng trên màn hình nhỏ. Mục hiện tại được tô xanh đậm và có aria-current.
- Dùng chung header, menu và đăng xuất cho dashboard, Nhạc nền và Trình chiếu. Các liên kết, vai trò nhà trai/nhà gái và đích mở thiệp giữ nguyên.
- Nút xem thiệp có viền nét đứt, mở tab mới.
- Giữ nguyên tính năng V2.9 upload ảnh trên điện thoại và toàn bộ nghiệp vụ khác.

## Cập nhật

1. Sao lưu project.
2. Giải nén ZIP chứa toàn bộ source lên D:\thuanmai-wedding, ghi đè các file tương ứng, không xóa file hiện có. Nếu có sửa đổi riêng sau V2.9, chỉ copy danh sách file ở dưới.
3. Nếu đã triển khai V2.9, **không cần SQL mới**. Nếu nâng cấp trực tiếp từ V2.8, vẫn chạy supabase/upgrade-v2.9.sql để hỗ trợ JPEG trên điện thoại.
4. Chạy npm run build; commit/push GitHub, đợi Vercel deploy; mở lại trang Admin trên điện thoại.
5. Thử các tab với cả nhà trai và nhà gái, kiểm tra Nhạc nền, Trình chiếu, Xem thiệp và Đăng xuất.

## File thay đổi từ V2.9

- app/admin/admin-navigation.tsx (mới)
- app/admin/page.tsx
- app/admin/music/page.tsx
- app/admin/slideshow/page.tsx
- app/globals.css
- UPGRADE-v2.10.md (hướng dẫn)

## Kiểm tra

- TypeScript và Next.js production build.
- Kiểm tra HTML render từ component thật, dùng CSS của dự án trên Chromium headless: 84 tổ hợp (7 tab × 2 vai trò × 6 chiều rộng 320, 360, 390, 430, 720, 1024px). Xác nhận ô đều, không tràn ngang, tab active và URL đúng, xem thiệp đúng bên và mở tab mới.
- Chưa kiểm tra trên iPhone thật hoặc tài khoản Supabase production; cần kiểm tra lại sau deploy.
