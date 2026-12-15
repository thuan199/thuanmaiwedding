# V2.2 - Import/Export khach moi

Baseline: thuanmai-wedding-baseline-20261215-150347.zip.

1. Giai nen patch vao thu muc project, ghi de dung cac file.
2. `npm install` de cai exceljs 4.4.0 va cap nhat package-lock.json.
3. `npm run typecheck`, `npm run build`, `npm run dev`.
4. Admin > Khach moi > Tao thiep hang loat > Tai Excel mau. Nhap cot `Tên khách mời` (dong 1 la tieu de), sheet dau tien, toi da 500 ten / 5 MB. Dong trong duoc bo qua; ten toi da 150 ky tu. Ten phai la van ban, khong dung cong thuc.
5. Chon file, kiem tra danh sach, mac dinh bo qua ten trung (khong phan biet hoa thuong, khoang trang thua, chuan Unicode). Bat tuy chon cho phep trung neu hai khach cung ten. Xac nhan tao thiep; xem ket qua. Server tu xac dinh side tu phien dang nhap, khong nhan side/token tu client.
6. Xuat ten + link hoac thong ke .xlsx. Link mac dinh la https://thuanmaiwedding.vercel.app/i/...; tuy chon NEXT_PUBLIC_SITE_URL trong .env.local va Vercel neu doi domain. CSV cu van giu nguyen.
7. Khong can SQL migration. Khong ghi de .env.local, public/music hay cac file giao dien thiep.
8. Sau khi test, commit ca package.json va package-lock.json moi do npm install sinh ra.

Kiem thu: import ten moi, ten trung trong file va trong DB, file loi, huy import, cho phep trung, export link co the nhan, kiem tra gioi han phan quyen ca hai ben. Kiem tra URL production sau deploy.

Gioi han: duplicate theo ten chi la canh bao, khong phai unique constraint. Neu hai phien quan tri import dong thoi, van co the tao ten trung. Khong tu dong retry sau loi mang de tranh tao lap. Khong co dependency npm trong baseline va registry khong truy cap duoc trong moi truong tao patch, nen chua chay full build/test ExcelJS.
