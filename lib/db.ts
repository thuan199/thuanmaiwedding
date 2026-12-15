import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from "next/headers";
import { defaults, type Settings } from "./types";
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
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  return !error && data ? user : null;
}
export async function wedding() {
  const client = db();
  const [s, p] = await Promise.all([
    client.from("wedding_settings").select("*").eq("id", 1).single(),
    client.from("wedding_photos").select("*").order("position").order("id"),
  ]);
  if (s.error || p.error) throw new Error("Không thể tải cấu hình thiệp cưới.");
  return {
    settings: { ...defaults, ...s.data } as Settings,
    photos: p.data ?? [],
  };
}
