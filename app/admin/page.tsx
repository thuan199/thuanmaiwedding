import { admin, db, wedding } from '@/lib/db';
import { redirect } from 'next/navigation';
import { saveGuest, deleteGuest, addPhoto, editPhoto, deletePhoto, deleteWish, logout } from './actions';
import Copy from './copy';
import Confirm from './confirm';
import SettingsForm from './settings-form';
import type { Guest, Photo } from '@/lib/types';
export const dynamic = 'force-dynamic';
const statuses = { pending: 'Chưa phản hồi', yes: 'Sẽ tham dự', no: 'Không tham dự' };
const sides = { groom: 'Thuần', bride: 'Mai', both: 'Cả hai' };
export default async function Admin({ searchParams }: {
    searchParams: Promise<{
        q?: string;
        status?: string;
        side?: string;
        tab?: string;
    }>;
}) {
    if (!await admin())
        redirect('/admin/login');
    const params = await searchParams;
    const { data, error } = await db().from('wedding_guests').select('*').order('created_at', { ascending: false });
    if (error)
        throw Error('Không thể tải khách mời');
    const guests = (data ?? []) as Guest[];
    const { settings, photos } = await wedding();
    const selected = guests.filter(g => g.guest_name.toLocaleLowerCase('vi').includes((params.q || '').toLocaleLowerCase('vi')) && (!params.status || g.status === params.status) && (!params.side || g.side === params.side));
    const tab = params.tab || 'guests';
    const wishes = tab === 'wishes' ? await db().from('wedding_wishes').select('id,display_name,message,created_at').order('created_at', { ascending: false }) : null;
    return <main className="admin"><header className="admin-header"><div><p className="eyebrow">Wedding management</p><h1>Thuần &amp; Mai</h1></div><form action={logout}><button className="outline">Đăng xuất</button></form></header><nav className="admin-nav"><a href="/admin?tab=guests" className={tab === 'guests' ? 'active' : ''}>Khách mời</a><a href="/admin?tab=settings" className={tab === 'settings' ? 'active' : ''}>Thông tin cưới</a><a href="/admin?tab=photos" className={tab === 'photos' ? 'active' : ''}>Album ảnh</a><a href="/admin?tab=wishes" className={tab === 'wishes' ? 'active' : ''}>Sổ lưu bút</a><a href="/" target="_blank" rel="noreferrer">Xem thiệp ↗</a></nav>{tab === 'wishes' ? <section className="admin-panel"><h2>Sổ lưu bút</h2>{wishes?.error ? <p>Không thể tải lời chúc. Kiểm tra migration SQL.</p> : ((wishes?.data ?? []) as {
                id: string;
                display_name: string;
                message: string;
                created_at: string;
            }[]).map(w => <article className="wish-card" key={w.id}><strong>{w.display_name}</strong><p>{w.message}</p><form action={deleteWish}><input type="hidden" name="id" value={w.id}/><Confirm /></form></article>)}</section> : tab === 'settings' ? <SettingsForm settings={settings}/> : tab === 'photos' ? <section className="admin-panel"><h2>Quản lý album</h2><form action={addPhoto} className="form fields"><label>URL ảnh trực tiếp<input type="url" name="url" required placeholder="https://live.staticflickr.com/...jpg"/></label><label>Mô tả<input name="caption"/></label><label>Thứ tự<input type="number" name="position" defaultValue={photos.length}/></label><button className="primary">Thêm ảnh</button></form><div className="photo-grid">{(photos as Photo[]).map(p => <article key={p.id}><img src={p.url} alt={p.caption || 'Ảnh cưới'}/><form action={editPhoto} className="form"><input type="hidden" name="id" value={p.id}/><label>Mô tả<input name="caption" defaultValue={p.caption}/></label><label>Thứ tự<input type="number" name="position" defaultValue={p.position}/></label><button className="outline">Lưu</button></form><form action={deletePhoto}><input type="hidden" name="id" value={p.id}/><Confirm /></form></article>)}</div></section> : <><div className="stats">{[['Tổng thiệp', guests.length], ['Sẽ tham dự', guests.filter(g => g.status === 'yes').length], ['Không tham dự', guests.filter(g => g.status === 'no').length], ['Chưa phản hồi', guests.filter(g => g.status === 'pending').length], ['Tổng người dự', guests.filter(g => g.status === 'yes').reduce((n, g) => n + g.attendees, 0)]].map(([label, n]) => <article key={label}><small>{label}</small><strong>{n}</strong></article>)}</div><section className="admin-panel"><h2>Tạo thiệp mời</h2><form action={saveGuest} className="form fields"><label>Tên trên thiệp<input name="guest_name" required maxLength={150} placeholder="Anh Minh và gia đình"/></label><label>Khách của<select name="side"><option value="both">Cả hai</option><option value="groom">Thuần</option><option value="bride">Mai</option></select></label><button className="primary">+ Tạo thiệp</button></form></section><section className="admin-panel"><div className="section-head"><h2>Danh sách khách mời</h2><a className="outline link" href="/api/export">Xuất Excel (CSV)</a></div><form method="get" className="filters"><input name="q" placeholder="Tìm tên khách" defaultValue={params.q}/><select name="status" defaultValue={params.status || ''}><option value="">Tất cả trạng thái</option>{Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><select name="side" defaultValue={params.side || ''}><option value="">Tất cả khách</option>{Object.entries(sides).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="outline">Tìm</button></form><div className="guest-list">{selected.map(g => <article key={g.id} className="guest-row"><div><strong>{g.guest_name}</strong><p className="small">{sides[g.side as keyof typeof sides]} · {g.first_opened_at ? 'Đã mở thiệp' : 'Chưa mở thiệp'}</p><span className={'status ' + g.status}>{statuses[g.status]}{g.status === 'yes' ? ' · ' + g.attendees + ' người' : ''}</span></div><div className="guest-actions"><Copy token={g.token}/><a className="outline link" href={'/i/' + g.token} target="_blank" rel="noreferrer">Xem</a><details><summary>Sửa / Xóa</summary><form action={saveGuest} className="form"><input type="hidden" name="id" value={g.id}/><input aria-label="Tên khách" name="guest_name" defaultValue={g.guest_name} required maxLength={150}/><select aria-label="Phía khách" name="side" defaultValue={g.side}>{Object.entries(sides).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="outline">Lưu</button></form><form action={deleteGuest}><input type="hidden" name="id" value={g.id}/><Confirm /></form></details></div></article>)}{!selected.length && <p>Chưa có khách mời phù hợp.</p>}</div></section></>}</main>;
}
