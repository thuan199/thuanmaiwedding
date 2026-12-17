import { admin, db, wedding } from '@/lib/db';
import { redirect } from 'next/navigation';
import { saveGuest, markGuestSent, deleteGuest, deleteWish } from './actions';
import Copy from './copy';
import Confirm from './confirm';
import GuestImport from './guest-import';
import { listGuests } from '@/lib/guest-list';
import SettingsForm from './settings-form';
import PhotoManager from './photos/photo-manager';
import AdminNavigation from "./admin-navigation";
export const dynamic = 'force-dynamic';
import { guestGroups } from "@/lib/guest-management";
import CopyInvitation from "./copy-invitation";
const statuses = { pending: 'Chưa phản hồi', yes: 'Sẽ tham dự', no: 'Không tham dự' };
const sides = { groom: 'Nhà trai', bride: 'Nhà gái' };
export default async function Admin({ searchParams }: {
    searchParams: Promise<{
        q?: string;
        group?: string;
        sent?: string;
        status?: string;
        tab?: string;
    }>;
}) {
    const user = await admin();
    if (!user) redirect('/admin/login');
    const side = user.side;
    const params = await searchParams;
    const guests = await listGuests(side);
    const { settings, photos } = await wedding(side);
    const selected = guests.filter(g => g.guest_name.toLocaleLowerCase('vi').includes((params.q || '').toLocaleLowerCase('vi')) && (!params.status || g.status === params.status) && (!params.group || (params.group === "none" ? !g.guest_group : g.guest_group === params.group)) && (!params.sent || (params.sent === "yes" ? !!g.sent_at : !g.sent_at)));
    const tab = params.tab === 'settings' || params.tab === 'common' || params.tab === 'photos' || params.tab === 'wishes' ? params.tab : 'guests';
    const wishes = tab === 'wishes' ? await db().from('wedding_wishes').select('id,display_name,message,created_at').eq('side', side).order('created_at', { ascending: false }) : null;
    return <main className="admin"><AdminNavigation side={side} email={user.email} active={tab}/>{tab === 'wishes' ? <section className="admin-panel"><h2>Sổ lưu bút</h2>{wishes?.error ? <p>Không thể tải lời chúc. Kiểm tra migration SQL.</p> : ((wishes?.data ?? []) as {
                id: string;
                display_name: string;
                message: string;
                created_at: string;
            }[]).map(w => <article className="wish-card" key={w.id}><strong>{w.display_name}</strong><p>{w.message}</p><form action={deleteWish}><input type="hidden" name="id" value={w.id}/><Confirm /></form></article>)}</section> : tab === 'settings' ? <SettingsForm key={side + '-event'} settings={settings} side={side} scope="event"/> : tab === 'common' ? <SettingsForm key={side + '-common'} settings={settings} side={side} scope="common"/> : tab === 'photos' ? <PhotoManager photos={photos} coverUrl={settings.cover_url}/> : <><div className="stats">{[['Tổng thiệp', guests.length], ['Đã gửi', guests.filter(g => g.sent_at).length], ['Chưa gửi', guests.filter(g => !g.sent_at).length], ['Sẽ tham dự', guests.filter(g => g.status === 'yes').length], ['Không tham dự', guests.filter(g => g.status === 'no').length], ['Chưa phản hồi', guests.filter(g => g.status === 'pending').length], ['Tổng người dự', guests.filter(g => g.status === 'yes').reduce((n, g) => n + g.attendees, 0)]].map(([label, n]) => <article key={label}><small>{label}</small><strong>{n}</strong></article>)}</div><section className="admin-panel"><h2>Tạo thiệp mời</h2><form action={saveGuest} className="form fields"><label>Tên trên thiệp<input name="guest_name" required maxLength={150} placeholder="Anh Minh và gia đình"/></label><label>Nhóm khách<select name="guest_group" ><option value="">Chưa phân nhóm</option>{guestGroups.map(x => <option key={x}>{x}</option>)}</select></label><label>Ghi chú<textarea name="guest_note" maxLength={500} /></label><p className="small">Bên mời: {sides[side]}</p><button className="primary">+ Tạo thiệp</button></form><GuestImport existingNames={guests.map(g => g.guest_name)}/></section><section className="admin-panel"><div className="section-head"><h2>Danh sách khách mời</h2><div className="buttons"><a className="outline link" href="/api/guest-excel?mode=links">Xuất tên và link (.xlsx)</a><a className="outline link" href="/api/guest-excel?mode=full">Xuất thống kê (.xlsx)</a><a className="outline link" href="/api/export">CSV</a></div></div><form method="get" className="filters"><input name="q" placeholder="Tìm tên khách" defaultValue={params.q}/><select name="status" defaultValue={params.status || ''}><option value="">Tất cả trạng thái</option>{Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><select name="group" defaultValue={params.group || ""}><option value="">Tất cả nhóm</option><option value="none">Chưa phân nhóm</option>{guestGroups.map(x => <option key={x}>{x}</option>)}</select><select name="sent" defaultValue={params.sent || ""}><option value="">Tất cả tình trạng gửi</option><option value="yes">Đã gửi</option><option value="no">Chưa gửi</option></select><button className="outline">Tìm</button><a className="outline link" href="/admin">Xóa lọc</a></form><div className="guest-list">{selected.map(g => <article key={g.id} className="guest-row"><div className="guest-main"><strong>{g.guest_name}</strong><p className="small">{g.guest_group || "Chưa phân nhóm"} · {g.sent_at ? "Đã gửi " + new Date(g.sent_at).toLocaleString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"}) : "Chưa gửi"}</p>{g.guest_note && <p className="small" style={{overflowWrap:"anywhere"}}>{g.guest_note}</p>}<p className="small">{sides[g.side as keyof typeof sides]} · {g.first_opened_at ? 'Đã mở thiệp' : 'Chưa mở thiệp'}</p><span className={'status ' + g.status}>{statuses[g.status]}{g.status === 'yes' ? ' · ' + g.attendees + ' người' : ''}</span></div><div className="guest-actions"><div className="guest-action-row"><Copy token={g.token}/><CopyInvitation token={g.token} name={g.guest_name} settings={settings}/><form action={markGuestSent}><input type="hidden" name="id" value={g.id}/><input type="hidden" name="sent" value={g.sent_at ? "no" : "yes"}/><button className="outline">{g.sent_at ? "Bỏ đánh dấu gửi" : "Đánh dấu đã gửi"}</button></form><a className="outline link" href={'/i/' + g.token} target="_blank" rel="noreferrer">Xem</a><details className="guest-manage"><summary>Quản lý</summary><div className="guest-editor"><form action={saveGuest} className="form guest-edit-form"><input type="hidden" name="id" value={g.id}/><label><span>Tên khách mời</span><input aria-label="Tên khách" name="guest_name" defaultValue={g.guest_name} required maxLength={150}/></label><label>Nhóm khách<select name="guest_group" defaultValue={g.guest_group}><option value="">Chưa phân nhóm</option>{guestGroups.map(x => <option key={x}>{x}</option>)}</select></label><label>Ghi chú<textarea name="guest_note" maxLength={500} defaultValue={g.guest_note}/></label><div className="guest-editor-actions"><button className="outline">Lưu thông tin</button></div></form><form action={deleteGuest} className="guest-delete-form"><input type="hidden" name="id" value={g.id}/><Confirm /></form></div></details></div></div></article>)}{!selected.length && <p>Chưa có khách mời phù hợp.</p>}</div></section></>}</main>;
}
