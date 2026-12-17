import { admin } from "@/lib/db";
import { redirect } from "next/navigation";
import MusicManager from "./music-manager";
import AdminNavigation from "../admin-navigation";
import { readMusic } from "./data";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await admin();
  if (!user) redirect("/admin/login");

  let snapshot;
  try { snapshot = await readMusic(); } catch { snapshot = null; }
  return (
    <main className="admin">
      <AdminNavigation side={user.side} email={user.email} active="music" />
      {snapshot
        ? <MusicManager initial={snapshot} />
        : <section className="admin-panel"><p role="alert">Không thể tải playlist. Vui lòng chạy SQL nâng cấp V2.7 trong Supabase, sau đó tải lại trang.</p></section>}
    </main>
  );
}
