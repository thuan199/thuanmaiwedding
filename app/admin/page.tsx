import { admin, db, wedding } from '@/lib/db';
import { redirect } from 'next/navigation';
import { saveGuest, deleteGuest, addPhoto, editPhoto, deletePhoto, deleteWish, logout } from './actions';
import Copy from './copy';
import Confirm from './confirm';
import GuestImport from './guest-import';
import { listGuests } from '@/lib/guest-list';
import SettingsForm from './settings-form';
import type { Photo } from '@/lib/types';
export const dynamic = 'force-dynamic';
const statuses = { pending: 'Chưa phản hồi', yes: 'Sẽ tham dự', no: 'Không tham dự' };
const sides = { groom: 'Nhà trai', bride: 'Nhà gái' };
export default async function Admin({ searchParams }: {
    searchParams: Promise<{
        q?: string;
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
    const selected = guests.filter(g => g.guest_name.toLocaleLowerCase('vi').includes((params.q || '').toLocaleLowerCase('vi')) && (!params.status || g.status === params.status));
    const tab = params.tab || 'guests';
    const wishes = tab === 'wishes' ? await db().from('wedding_wishes').select('id,display_name,message,created_at').eq('side', side).order('created_at', { ascending: false }) : null;
    return <main className="admin"><header className="admin-header"><div><p className="eyebrow">Quản trị · {sides[side]}</p><p className="small">{user.email}</p><h1>Thuần &amp; Mai</h1></div><form action={logout}><button className="outline">Đăng xuất</button></form></header><nav className="admin-nav"><a href="/admin?tab=guests" className={tab === 'guests' ? 'active' : ''}>Khách mời</a><a href="/admin?tab=settings" className={tab === 'settings' ? 'active' : ''}>Thiệp {sides[side].toLowerCase()}</a><a href="/admin?tab=common" className={tab === 'common' ? 'active' : ''}>Thông tin chung</a><a href="/admin?tab=photos" className={tab === 'photos' ? 'active' : ''}>Album ảnh</a><a href="/admin?tab=wishes" className={tab === 'wishes' ? 'active' : ''}>Sổ lưu bút</a><a href={'/' + side} target="_blank" rel="noreferrer">Xem thiệp {sides[side].toLowerCase()} ↗</a></nav>{tab === 'wishes' ? <section className="admin-panel"><h2>Sổ lưu bút</h2>{wishes?.error ? <p>Không thể tải lời chúc. Kiểm tra migration SQL.</p> : ((wishes?.data ?? []) as {
                id: string;
                display_name: string;
                message: string;
                created_at: string;
            }[]).map(w => <article className="wish-card" key={w.id}><strong>{w.display_name}</strong><p>{w.message}</p><form action={deleteWish}><input type="hidden" name="id" value={w.id}/><Confirm /></form></article>)}</section> : tab === 'settings' ? <SettingsForm key={side + '-event'} settings={settings} side={side} scope="event"/> : tab === 'common' ? <SettingsForm key={side + '-common'} settings={settings} side={side} scope="common"/> : tab === 'photos' ? <section className="admin-panel"><h2>Quản lý album dùng chung</h2><p className="small">Ảnh được hiển thị trên cả hai thiệp.</p><form action={addPhoto} className="form fields"><label>URL ảnh trực tiếp<input type="url" name="url" required placeholder="https://live.staticflickr.com/...jpg"/></label><label>Mô tả<input name="caption"/></label><label>Thứ tự<input type="number" name="position" defaultValue={photos.length}/></label><button className="primary">Thêm ảnh</button></form><div className="photo-grid">{(photos as Photo[]).map(p => <article key={p.id}><img src={p.url} alt={p.caption || 'Ảnh cưới'}/><form action={editPhoto} className="form"><input type="hidden" name="id" value={p.id}/><label>Mô tả<input name="caption" defaultValue={p.caption}/></label><label>Thứ tự<input type="number" name="position" defaultValue={p.position}/></label><button className="outline">Lưu</button></form><form action={deletePhoto}><input type="hidden" name="id" value={p.id}/><Confirm /></form></article>)}</div></section> : <><div className="stats">{[['Tổng thiệp', guests.length], ['Sẽ tham dự', guests.filter(g => g.status === 'yes').length], ['Không tham dự', guests.filter(g => g.status === 'no').length], ['Chưa phản hồi', guests.filter(g => g.status === 'pending').length], ['Tổng người dự', guests.filter(g => g.status === 'yes').reduce((n, g) => n + g.attendees, 0)]].map(([label, n]) => <article key={label}><small>{label}</small><strong>{n}</strong></article>)}</div><section className="admin-panel"><h2>Tạo thiệp mời</h2><form action={saveGuest} className="form fields"><label>Tên trên thiệp<input name="guest_name" required maxLength={150} placeholder="Anh Minh và gia đình"/></label><p className="small">Bên mời: {sides[side]}</p><button className="primary">+ Tạo thiệp</button></form><GuestImport existingNames={guests.map(g => g.guest_name)}/></section><section className="admin-panel"><div className="section-head"><h2>Danh sách khách mời</h2><div className="buttons"><a className="outline link" href="/api/guest-excel?mode=links">Xuất tên và link (.xlsx)</a><a className="outline link" href="/api/guest-excel?mode=full">Xuất thống kê (.xlsx)</a><a className="outline link" href="/api/export">CSV</a></div></div><form method="get" className="filters"><input name="q" placeholder="Tìm tên khách" defaultValue={params.q}/><select name="status" defaultValue={params.status || ''}><option value="">Tất cả trạng thái</option>{Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="outline">Tìm</button></form><div className="guest-list">{selected.map(g => <article key={g.id} className="guest-row"><div className="guest-main"><strong>{g.guest_name}</strong><p className="small">{sides[g.side as keyof typeof sides]} · {g.first_opened_at ? 'Đã mở thiệp' : 'Chưa mở thiệp'}</p><span className={'status ' + g.status}>{statuses[g.status]}{g.status === 'yes' ? ' · ' + g.attendees + ' người' : ''}</span></div><div className="guest-actions"><div className="guest-action-row"><Copy token={g.token}/><a className="outline link" href={'/i/' + g.token} target="_blank" rel="noreferrer">Xem</a><details className="guest-manage"><summary>Quản lý</summary><div className="guest-editor"><form action={saveGuest} className="form guest-edit-form"><input type="hidden" name="id" value={g.id}/><label><span>Tên khách mời</span><input aria-label="Tên khách" name="guest_name" defaultValue={g.guest_name} required maxLength={150}/></label><div className="guest-editor-actions"><button className="outline">Lưu tên</button></div></form><form action={deleteGuest} className="guest-delete-form"><input type="hidden" name="id" value={g.id}/><Confirm /></form></div></details></div></div></article>)}{!selected.length && <p>Chưa có khách mời phù hợp.</p>}</div></section></>}</main>;
}
