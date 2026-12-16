import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from "next/headers";
import { defaults, eventKeys, type Side, type Settings, type Photo } from "./types";
export function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function auth() {
  const jar = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),

        setAll(
          values: {
            name: string;
            value: string;
            options: CookieOptions;
          }[],
        ) {
          try {
            values.forEach(({ name, value, options }) => {
              jar.set(name, value, options);
            });
          } catch {
            // Server Component cannot modify cookies.
          }
        },
      },
    },
  );
}
export async function admin() {
  const client = await auth();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await db()
    .from("wedding_admins")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data || (data.role !== 'GROOM' && data.role !== 'BRIDE')) return null;
  const side: Side = data.role === 'GROOM' ? 'groom' : 'bride';
  return { ...user, side };
}
export async function wedding(side: Side = "groom") {
  const client = db();
  const [s, p, e] = await Promise.all([
    client.from("wedding_settings").select("*").eq("id", 1).single(),

    client.from("wedding_photos").select("*").order("position").order("id"),
    client.from("wedding_events").select("*").eq("side", side).single(),
  ]);
  if (s.error || p.error || e.error || !e.data) throw new Error("Không thể tải cấu hình thiệp cưới.");
  const event = e.data;
  return {
    settings: { ...defaults, ...s.data, ...Object.fromEntries(eventKeys.map(key => [key, event[key]])) } as Settings,
    photos: (p.data ?? []).map((row): Photo => ({
      id: row.id, url: row.url, caption: row.caption, position: row.position,
      thumbnail_url: row.thumbnail_url ?? null, width: row.width ?? null, height: row.height ?? null,
      has_original: !!row.original_path,
    })),
  };
}
