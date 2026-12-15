'use server';
import { auth, admin, db } from '@/lib/db';
import { defaults } from '@/lib/types';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { randomBytes } from 'crypto';
const val = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
async function guard() { if (!await admin())
    redirect('/admin/login'); return db(); }
function refresh() { revalidatePath('/admin'); revalidatePath('/'); revalidatePath('/i/[token]', 'page'); }
export async function login(f: FormData) { const c = await auth(); const { error } = await c.auth.signInWithPassword({ email: val(f, 'email'), password: String(f.get('password') ?? '') }); if (error)
    redirect('/admin/login?error=1'); if (!await admin()) {
    await c.auth.signOut();
    redirect('/admin/login?error=1');
} redirect('/admin'); }
export async function logout() { await (await auth()).auth.signOut(); redirect('/admin/login'); }
export async function saveGuest(f: FormData) { const c = await guard(); const guest_name = val(f, 'guest_name'), side = val(f, 'side'), id = val(f, 'id'); if (!guest_name || guest_name.length > 150 || !['groom', 'bride', 'both'].includes(side))
    throw Error('Thông tin khách không hợp lệ'); const q = id ? c.from('wedding_guests').update({ guest_name, side }).eq('id', id) : c.from('wedding_guests').insert({ guest_name, side, token: randomBytes(12).toString('base64url') }); const { error } = await q; if (error)
    throw Error('Không thể lưu khách mời'); refresh(); }
export async function deleteGuest(f: FormData) { const c = await guard(); const { error } = await c.from('wedding_guests').delete().eq('id', val(f, 'id')); if (error)
    throw Error('Không thể xóa'); refresh(); }
export async function saveSettings(f: FormData) { const c = await guard(); const data: Record<string, string> = {}; for (const key of Object.keys(defaults)) {
    const v = val(f, key);
    if (key.endsWith('_url') && v && !/^https:\/\//i.test(v))
        throw Error('URL phải bắt đầu bằng https://');
    if (key.endsWith('_time') && v && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))
        throw Error('Ngày giờ không hợp lệ');
    data[key] = v;
} if (!data.groom || !data.bride)
    throw Error('Vui lòng nhập tên cô dâu và chú rể'); const { error } = await c.from('wedding_settings').update(data).eq('id', 1); if (error)
    throw Error('Không thể lưu cấu hình'); refresh(); }
export async function addPhoto(f: FormData) { const c = await guard(); const url = val(f, 'url'), caption = val(f, 'caption'), position = Number(val(f, 'position') || 0); if (!/^https:\/\//i.test(url) || !Number.isSafeInteger(position))
    throw Error('Thông tin ảnh không hợp lệ'); const { error } = await c.from('wedding_photos').insert({ url, caption, position }); if (error)
    throw Error('Không thể thêm ảnh'); refresh(); }
export async function editPhoto(f: FormData) { const c = await guard(); const position = Number(val(f, 'position')); if (!Number.isSafeInteger(position))
    throw Error('Thứ tự không hợp lệ'); const { error } = await c.from('wedding_photos').update({ position, caption: val(f, 'caption') }).eq('id', val(f, 'id')); if (error)
    throw Error('Không thể cập nhật ảnh'); refresh(); }
export async function deletePhoto(f: FormData) { const c = await guard(); const { error } = await c.from('wedding_photos').delete().eq('id', val(f, 'id')); if (error)
    throw Error('Không thể xóa ảnh'); refresh(); }
export async function deleteWish(f: FormData) { const c = await guard(); const { error } = await c.from('wedding_wishes').delete().eq('id', val(f, 'id')); if (error)
    throw Error('Không thể xóa lời chúc'); refresh(); }
