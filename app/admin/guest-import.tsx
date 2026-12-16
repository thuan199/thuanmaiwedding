'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { importGuests } from './actions';
import { classifyGuests, cleanGuestName, MAX_EXCEL_BYTES, MAX_IMPORT_ROWS } from '@/lib/guest-import';
import styles from './guest-import.module.css';

import { validGuestDetails } from "@/lib/guest-management";
type Row = { row: number; name: string; group: string; note: string };
export default function GuestImport({ existingNames }: { existingNames: string[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [filename, setFilename] = useState('');
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const checked = classifyGuests(rows.map(r => r.name), existingNames);
  const invalid = checked.filter((r,i) => !r.valid || !validGuestDetails(rows[i].group, rows[i].note)).length;
  const duplicates = checked.filter(r => r.valid && r.duplicate).length;
  const eligible = checked.length - invalid - (allowDuplicates ? 0 : duplicates);
  function reset() {
    setRows([]); setFilename(''); setAllowDuplicates(false);
    if (input.current) input.current.value = '';
  }
  async function read(file?: File) {
    if (!file || busyRef.current) return;
    busyRef.current = true; setBusy(true); setRows([]); setFilename('');
    setAllowDuplicates(false); setNotice(null);
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > MAX_EXCEL_BYTES)
        throw new Error('Chỉ hỗ trợ .xlsx, dung lượng tối đa 5 MB.');
      const { Workbook } = await import('exceljs');
      const book = new Workbook();
      await book.xlsx.load(await file.arrayBuffer() as unknown as Parameters<typeof book.xlsx.load>[0]);
      const sheet = book.worksheets[0];
      if (!sheet) throw new Error('File không có sheet dữ liệu.');
      if (sheet.rowCount > 10001) throw new Error('File có quá nhiều dòng. Hãy dùng file mẫu.');
      const header = sheet.getRow(1).values;
      const cells = Array.isArray(header) ? header : [];
      const col = cells.findIndex(v => typeof v === 'string' && cleanGuestName(v).toLocaleLowerCase('vi') === 'tên khách mời');
      if (col < 1) throw new Error('Không tìm thấy cột Tên khách mời tại dòng 1.');
      const groupCol = cells.findIndex(v => typeof v === "string" && cleanGuestName(v).toLocaleLowerCase("vi") === "nhóm khách");
      const noteCol = cells.findIndex(v => typeof v === "string" && cleanGuestName(v).toLocaleLowerCase("vi") === "ghi chú");
      const result: Row[] = [];
      for (let i = 2; i <= sheet.rowCount; i++) {
        const cell = sheet.getRow(i).getCell(col);
        if (cell.value == null || !cell.text.trim()) continue;
        if (typeof cell.value !== 'string' && !(typeof cell.value === 'object' && 'richText' in cell.value))
          throw new Error(`Dòng ${i}: tên khách phải là văn bản, không phải công thức hoặc số.`);
        result.push({ row: i, name: cleanGuestName(cell.text), group: groupCol > 0 ? sheet.getRow(i).getCell(groupCol).text.trim() : "", note: noteCol > 0 ? sheet.getRow(i).getCell(noteCol).text.trim() : "" });
        if (result.length > MAX_IMPORT_ROWS) throw new Error('Tối đa 500 khách mỗi lần import.');
      }
      if (!result.length) throw new Error('File không có tên khách mời.');
      setRows(result); setFilename(file.name);
    } catch (error) {
      setNotice({ ok: false, message: error instanceof Error ? error.message : 'Không thể đọc file Excel.' });
      if (input.current) input.current.value = '';
    } finally { busyRef.current = false; setBusy(false); }
  }
  async function submit() {
    if (busyRef.current || invalid || !eligible) return;
    busyRef.current = true; setBusy(true); setNotice(null);
    try {
      const result = await importGuests(rows.map(({name,group,note}) => ({name,group,note})), allowDuplicates);
      setNotice(result);
      if (result.ok) { reset(); router.refresh(); }
    } catch { setNotice({ ok: false, message: 'Không thể xác nhận kết quả. Hãy tải lại danh sách trước khi thử lại.' }); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <div className={styles.box}>
    <h3>Tạo thiệp hàng loạt từ Excel</h3>
    <p className="small">Tải file mẫu, nhập tên khách mời rồi chọn file .xlsx (tối đa 500 khách, 5 MB). Nhóm khách và ghi chú không bắt buộc. Nhóm hợp lệ: Bạn bè, Đồng nghiệp, Họ hàng, Hàng xóm, Khác. Khách tự động thuộc bên đang đăng nhập.</p>
    <div className={styles.tools}>
      <a className="outline link" href="/api/guest-excel?mode=template">Tải Excel mẫu</a>
      <a className="outline link" href="/api/guest-excel?mode=links">Xuất tên và link thiệp</a>
    </div>
    <label className={styles.file}>Chọn file Excel<input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={busy} onChange={e => void read(e.target.files?.[0])}/></label>
    {filename && <p className="small">{filename}</p>}
    {rows.length > 0 && <>
      <div className={styles.summary}>Tổng: {rows.length} · Trùng: {duplicates} · Không hợp lệ: {invalid} · Sẽ tạo: {eligible}</div>
      <div className={styles.preview}><table><thead><tr><th>Dòng</th><th>Tên khách mời</th><th>Nhóm khách</th><th>Ghi chú</th><th>Kiểm tra</th></tr></thead><tbody>
      {checked.map((r, i) => <tr key={rows[i].row}><td>{rows[i].row}</td><td>{r.name}</td><td>{rows[i].group}</td><td>{rows[i].note}</td><td>{!validGuestDetails(rows[i].group, rows[i].note) ? "Nhóm hoặc ghi chú không hợp lệ" : !r.valid ? 'Tên không hợp lệ' : r.duplicate ? 'Trùng tên' : 'Hợp lệ'}</td></tr>)}
      </tbody></table></div>
      <label className={styles.check}><input type="checkbox" checked={allowDuplicates} disabled={busy} onChange={e => setAllowDuplicates(e.target.checked)}/> Cho phép tạo cả khách trùng tên</label>
      {invalid > 0 && <p role="alert">Hãy sửa tên, nhóm hoặc ghi chú không hợp lệ trong Excel rồi chọn lại file.</p>}
      <div className={styles.tools}><button className="outline" type="button" disabled={busy} onClick={reset}>Hủy</button><button className="primary" type="button" disabled={busy || !!invalid || !eligible} onClick={() => void submit()}>{busy ? 'Đang xử lý...' : `Tạo ${eligible} thiệp`}</button></div>
    </>}
    {busy && <p role="status">Đang xử lý dữ liệu...</p>}
    {notice && <p className={notice.ok ? styles.success : styles.error} role={notice.ok ? 'status' : 'alert'}>{notice.message}</p>}
  </div>;
}
