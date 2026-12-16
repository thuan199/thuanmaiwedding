import { admin } from "@/lib/db";
import { redirect } from "next/navigation";
import MusicManager from "./music-manager";
import { readMusic } from "./data";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await admin();
  if (!user) redirect("/admin/login");

  let snapshot;
  try { snapshot = await readMusic(); } catch { snapshot = null; }
  return (
    <main className="admin">
      <header className="admin-header">
        <div><p className="eyebrow">Quản trị</p><h1>Nhạc nền</h1></div>
        <a href="/admin" className="outline link">Về quản trị</a>
      </header>
      {snapshot
        ? <MusicManager initial={snapshot} />
        : <section className="admin-panel"><p role="alert">Không thể tải playlist. Vui lòng chạy SQL nâng cấp V2.7 trong Supabase, sau đó tải lại trang.</p></section>}
    </main>
  );
}
