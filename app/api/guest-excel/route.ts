import { admin } from '@/lib/db';
import { listGuests } from '@/lib/guest-list';
import { Workbook } from 'exceljs';
import { guestGroups } from '@/lib/guest-management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function siteOrigin() {
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://thuanmaiwedding.vercel.app');
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid site URL');
  return url.origin;
}
export async function GET(request: Request) {
  const user = await admin();
  if (!user) return new Response('Forbidden', { status: 403 });
  const mode = new URL(request.url).searchParams.get('mode') || 'links';
  if (!['template', 'links', 'full'].includes(mode)) return new Response('Invalid mode', { status: 400 });
  try {
    const book = new Workbook();
    const sheet = book.addWorksheet('Khach moi', { views: [{ state: 'frozen', ySplit: 1 }] });
    if (mode === 'template') {
      sheet.columns = [{ header: 'Tên khách mời', key: 'name', width: 50 }, { header: 'Nhóm khách', key: 'group', width: 25 }, { header: 'Ghi chú', key: 'note', width: 50 }];
      // Dropdown for the 500 guest rows supported by the importer.
      for (let row = 2; row <= 501; row++) {
        sheet.getCell(`B${row}`).dataValidation = {
          type: 'list',
          allowBlank: true,
          formulae: [`"${guestGroups.join(',')}"`],
          showErrorMessage: true,
          errorStyle: 'stop',
          errorTitle: 'Nhóm khách không hợp lệ',
          error: 'Vui lòng chọn nhóm khách trong danh sách hoặc để trống.',
        };
      }
      // Empty template: no example names accidentally imported.
    } else {
      const guests = await listGuests(user.side);
      sheet.columns = [
        { header: 'STT', key: 'number', width: 9 },
        { header: 'Tên khách mời', key: 'name', width: 40 },
        { header: 'Link thiệp', key: 'link', width: 76 },
        ...(mode === 'full' ? [
          { header: 'Nhóm khách', key: 'group', width: 25 },
          { header: 'Ghi chú', key: 'note', width: 50 },
          { header: 'Trạng thái gửi', key: 'sent', width: 20 },
          { header: 'Thời gian gửi', key: 'sentAt', width: 25 },
          { header: 'Đã mở thiệp', key: 'opened', width: 20 },
          { header: 'Trạng thái tham dự', key: 'status', width: 24 },
          { header: 'Số người tham dự', key: 'attendees', width: 20 },
        ] : []),
      ];
      const origin = siteOrigin();
      for (const [i, g] of guests.entries()) {
        const link = `${origin}/i/${encodeURIComponent(g.token)}`;
        const row = sheet.addRow({ number: i + 1, name: g.guest_name,
          link: { text: link, hyperlink: link },
          ...(mode === 'full' ? { group: g.guest_group, note: g.guest_note, sent: g.sent_at ? 'Đã gửi' : 'Chưa gửi', sentAt: g.sent_at ? new Date(g.sent_at).toLocaleString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'}) : '', opened: g.first_opened_at ? 'Đã mở' : 'Chưa mở',
            status: { yes: 'Sẽ tham dự', no: 'Không tham dự', pending: 'Chưa phản hồi' }[g.status], attendees: g.attendees } : {}) });
        row.getCell('link').font = { color: { argb: 'FF0563C1' }, underline: true };
      }
    }
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3F5F27' } };
    sheet.getRow(1).height = 24;
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
    const buffer = await book.xlsx.writeBuffer();
    const name = mode === 'template' ? 'MauKhachMoi.xlsx' : `DanhSachThiep-${user.side}-${mode}.xlsx`;
    return new Response(new Uint8Array(buffer as ArrayBuffer), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store',
    } });
  } catch (error) { console.error('guest-excel', error); return new Response('Không thể xuất Excel', { status: 500 }); }
}
