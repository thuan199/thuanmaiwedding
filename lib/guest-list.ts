import 'server-only';
import { db } from './db';
import type { Guest, Side } from './types';

// Supabase normally limits a single response to 1000 rows.
export async function listGuests(side: Side): Promise<Guest[]> {
  const client = db();
  const all: Guest[] = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const { data, error } = await client.from('wedding_guests').select('*')
      .eq('side', side).order('created_at', { ascending: false }).order('id')
      .range(start, start + size - 1);
    if (error) throw new Error('Cannot load guest list');
    all.push(...(data ?? []) as Guest[]);
    if (!data || data.length < size) return all;
  }
}
