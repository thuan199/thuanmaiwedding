import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
    const raw = Number(new URL(request.url).searchParams.get('limit') || 100);
    const limit = Number.isSafeInteger(raw) ? Math.min(1000, Math.max(1, raw)) : 100;
    const { data, error } = await db().from('wedding_wishes').select('id,display_name,message,created_at').order('created_at', { ascending: false }).limit(limit);
    return error ? NextResponse.json({ error: 'load' }, { status: 500 }) : NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const token = typeof body.token === 'string' ? body.token : '';
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        if (!/^[a-f0-9]{48}$/.test(token) || !message || message.length > 500)
            return NextResponse.json({ error: 'invalid' }, { status: 400 });
        const c = db();
        const { data: g, error } = await c.from('wedding_guests').select('id,guest_name').eq('token', token).maybeSingle();
        if (error || !g)
            return NextResponse.json({ error: 'invalid' }, { status: 403 });
        const result = await c.from('wedding_wishes').upsert({ guest_id: g.id, display_name: g.guest_name, message, created_at: new Date().toISOString() }, { onConflict: 'guest_id' });
        return NextResponse.json({ ok: !result.error }, { status: result.error ? 500 : 200 });
    }
    catch {
        return NextResponse.json({ error: 'invalid' }, { status: 400 });
    }
}
