import type { Side } from "@/lib/types";
import { logout } from "./actions";

const sideNames = { groom: "Nhà trai", bride: "Nhà gái" } as const;
export type AdminTab = "guests" | "settings" | "common" | "photos" | "music" | "slideshow" | "wishes";

// Shared navigation on the main dashboard and the two standalone admin pages.
export default function AdminNavigation({ side, email, active }: {
  side: Side;
  email?: string | null;
  active: AdminTab;
}) {
  const sideLabel = sideNames[side].toLowerCase();
  const tabs: { id: AdminTab; label: string; href: string }[] = [
    { id: "guests", label: "Khách mời", href: "/admin?tab=guests" },
    { id: "settings", label: `Thiệp ${sideLabel}`, href: "/admin?tab=settings" },
    { id: "common", label: "Thông tin chung", href: "/admin?tab=common" },
    { id: "photos", label: "Album ảnh", href: "/admin?tab=photos" },
    { id: "music", label: "Nhạc nền", href: "/admin/music" },
    { id: "slideshow", label: "Trình chiếu ảnh cưới", href: "/admin/slideshow" },
    { id: "wishes", label: "Sổ lưu bút", href: "/admin?tab=wishes" },
  ];

  return <>
    <header className="admin-header admin-shell-header">
      <div className="admin-identity">
        <p className="eyebrow">Quản trị · {sideNames[side]}</p>
        {email && <p className="small admin-email">{email}</p>}
        <h1>Thuần &amp; Mai</h1>
      </div>
      <form action={logout}><button type="submit" className="outline">Đăng xuất</button></form>
    </header>
    <nav className="admin-nav" aria-label="Menu quản trị">
      {tabs.map(tab => (
        <a key={tab.id} href={tab.href}
          className={active === tab.id ? "active" : undefined}
          aria-current={active === tab.id ? "page" : undefined}>
          {tab.label}
        </a>
      ))}
      <a href={`/${side}`} className="admin-nav-preview" target="_blank" rel="noopener noreferrer"
        aria-label={`Xem thiệp ${sideLabel} (mở tab mới)`}>
        <span>Xem thiệp {sideLabel}</span><span className="admin-nav-external-icon" aria-hidden="true" />
      </a>
    </nav>
  </>;
}
