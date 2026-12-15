import { db } from '@/lib/db';
import { isSide } from '@/lib/types';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
    const side = new URL(request.url).searchParams.get('side') ?? 'groom';
    if (!isSide(side)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
    const raw = Number(new URL(request.url).searchParams.get('limit') || 100);
    const limit = Number.isSafeInteger(raw) ? Math.min(1000, Math.max(1, raw)) : 100;
    const { data, error } = await db().from('wedding_wishes').select('id,display_name,message,created_at').eq('side', side).order('created_at', { ascending: false }).limit(limit);
    if (error) { console.error('Load wishes:', error.code); return NextResponse.json({ error: 'load' }, { status: 500 }); }
    return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
    try {
        const raw = await request.text();
        if (raw.length > 12000) return NextResponse.json({ error: 'invalid' }, { status: 413 });
        const body = JSON.parse(raw);
        const token = typeof body.token === 'string' ? body.token : '';
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        let name = typeof body.name === 'string' ? body.name.trim() : '';
        if (!message || message.length > 500 || (token && !/^(?:[a-f0-9]{48}|[A-Za-z0-9_-]{16})$/.test(token)))
            return NextResponse.json({ error: 'invalid' }, { status: 400 });
        const c = db();
        let guestId: string | null = null;
        let side: unknown = body.side ?? 'groom';
        if (token) {
            const { data: g, error } = await c.from('wedding_guests').select('id,guest_name,side').eq('token', token).maybeSingle();
            if (error || !g) return NextResponse.json({ error: 'invalid' }, { status: 403 });
            guestId = g.id; name = g.guest_name; side = g.side;
        }
        if (!isSide(side) || !name || name.length > 150) return NextResponse.json({ error: 'invalid' }, { status: 400 });
        const { data, error } = await c.rpc('submit_wedding_wish_v2', { p_guest_id: guestId, p_name: name, p_message: message, p_side: side });
        if (error) { console.error('Save wish:', error.code); return NextResponse.json({ error: 'save' }, { status: 500 }); }
        return data === true ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'rate' }, { status: 429 });
    } catch { return NextResponse.json({ error: 'invalid' }, { status: 400 }); }
}
