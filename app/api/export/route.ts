import { admin } from "@/lib/db";
import { listGuests } from "@/lib/guest-list";
export async function GET() {
  const user = await admin();
  if (!user) return new Response("Forbidden", { status: 403 });
  let data;
  try { data = (await listGuests(user.side)).reverse(); }
  catch { return new Response("Export failed", { status: 500 }); }
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const lines = [
    ["Khách mời", "Phía", "Trạng thái", "Số người", "Mở thiệp", "Phản hồi", "Nhóm khách", "Ghi chú", "Trạng thái gửi", "Thời gian gửi"],
    ...(data ?? []).map((g) => [
      g.guest_name,
      (
        { groom: "Thuần", bride: "Mai", both: "Cả hai" } as Record<
          string,
          string
        >
      )[g.side],
      (
        {
          yes: "Sẽ tham dự",
          no: "Không tham dự",
          pending: "Chưa phản hồi",
        } as Record<string, string>
      )[g.status],
      g.attendees,
      g.first_opened_at,
      g.responded_at,
      g.guest_group, g.guest_note, g.sent_at ? "Đã gửi" : "Chưa gửi", g.sent_at,
    ]),
  ];
  return new Response(
    "\uFEFF" + lines.map((r) => r.map(cell).join(",")).join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="khach-moi-' + user.side + '.csv"',
        "Cache-Control": "no-store",
      },
    },
  );
}
