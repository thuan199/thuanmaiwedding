"use server";
import { auth, admin, db } from "@/lib/db";
import { defaults, isEventKey } from "@/lib/types";
import { parsePlaylist, validMusicUrl } from "@/lib/music-playlist";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { listGuests } from "@/lib/guest-list";
import { cleanGuestName, classifyGuests, MAX_IMPORT_ROWS } from "@/lib/guest-import";
import { validGuestDetails } from "@/lib/guest-management";
const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function guard() {
  const user = await admin();
  if (!user) redirect("/admin/login");
  return { c: db(), side: user.side };
}
function refresh() {
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/groom");
  revalidatePath("/bride");
  revalidatePath("/i/[token]", "page");
}
export async function login(f: FormData) {
  const c = await auth();
  const { error } = await c.auth.signInWithPassword({
    email: val(f, "email"),
    password: String(f.get("password") ?? ""),
  });
  if (error) redirect("/admin/login?error=1");
  if (!(await admin())) {
    await c.auth.signOut();
    redirect("/admin/login?error=1");
  }
  redirect("/admin");
}
export async function logout() {
  const user = await admin();
    const target = user?.side === 'bride'
        ? '/bride'
        : '/groom';
    await (await auth()).auth.signOut();
    redirect(target);
}
export async function saveGuest(f: FormData) {
  const { c, side } = await guard();
  const guest_name = val(f, "guest_name"),
    id = val(f, "id");
  if (!guest_name || guest_name.length > 150)
    throw Error("Thông tin khách không hợp lệ");
  const guest_group = val(f, "guest_group"), guest_note = val(f, "guest_note");
  if (!validGuestDetails(guest_group, guest_note)) throw Error("Nhóm hoặc ghi chú không hợp lệ");
  const q = id
    ? c
        .from("wedding_guests")
        .update({ guest_name, guest_group, guest_note })
        .eq("id", id)
        .eq("side", side)
    : c
        .from("wedding_guests")
        .insert({
          guest_name, guest_group, guest_note,
          side,
          token: randomBytes(12).toString("base64url"),
        });
  const { data, error } = await q.select("id").single();
  if (error || !data) throw Error("Không thể lưu khách mời");
  refresh();
}
// The browser parses Excel for preview; the server validates again and owns side/token.
export async function importGuests(names: unknown, allowDuplicates: unknown): Promise<{
  ok: boolean; message: string; created: number; skipped: number;
}> {
  const fail = (message: string) => ({ ok: false, message, created: 0, skipped: 0 });
  const user = await admin();
  if (!user) return fail("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
  if (!Array.isArray(names) || !names.length || names.length > MAX_IMPORT_ROWS ||
      names.some(n => !n || typeof n !== "object" || typeof n.name !== "string" || n.name.length > 1000 || typeof n.group !== "string" || typeof n.note !== "string" || !validGuestDetails(n.group, n.note)) ||
      typeof allowDuplicates !== "boolean") return fail("Danh sách không hợp lệ.");
  try {
    const existing = await listGuests(user.side);
    const checked = classifyGuests(names.map(n => cleanGuestName(n.name)), existing.map(g => g.guest_name));
    if (checked.some(g => !g.valid)) return fail("Có tên khách không hợp lệ (tối đa 150 ký tự).");
    const rows = checked.flatMap((g, i) => allowDuplicates || !g.duplicate ? [{
      guest_name: g.name, guest_group: names[i].group, guest_note: names[i].note, side: user.side, token: randomBytes(12).toString("base64url"),
    }] : []);
    const skipped = checked.length - rows.length;
    if (rows.length) {
      // One insert statement: no partially imported batches on a database error.
      const { error } = await db().from("wedding_guests").insert(rows);
      if (error) { console.error("importGuests", error.code); return fail("Không thể tạo thiệp. Vui lòng tải lại danh sách trước khi thử lại."); }
      refresh();
    }
    return { ok: true, created: rows.length, skipped,
      message: `Đã tạo ${rows.length} thiệp, bỏ qua ${skipped} khách trùng tên.` };
  } catch (error) {
    console.error("importGuests", error);
    return fail("Không thể hoàn tất import. Vui lòng tải lại danh sách để kiểm tra trước khi thử lại.");
  }
}

export async function markGuestSent(f: FormData) {
  const { c, side } = await guard();
  const sent = val(f, "sent");
  if (sent !== "yes" && sent !== "no") throw Error("Trạng thái không hợp lệ");
  const { error } = await c.from("wedding_guests").update({ sent_at: sent === "yes" ? new Date().toISOString() : null }).eq("id", val(f, "id")).eq("side", side);
  if (error) throw Error("Không thể cập nhật trạng thái gửi");
  revalidatePath("/admin");
}
export async function deleteGuest(f: FormData) {
  const { c, side } = await guard();
  const { data, error } = await c
    .from("wedding_guests")
    .delete()
    .eq("id", val(f, "id"))
    .eq("side", side)
    .select("id")
    .single();
  if (error || !data) throw Error("Không thể xóa khách mời");
  refresh();
}
export async function saveSettings(
  _previous: { status: "idle" | "success" | "error"; message: string },
  f: FormData,
): Promise<{ status: "idle" | "success" | "error"; message: string }> {
  const { c, side } = await guard();
  const scope = val(f, "scope");
  if (scope !== "event" && scope !== "common")
    return { status: "error", message: "Phạm vi lưu không hợp lệ." };
  const data: Record<string, string> = {};
  for (const key of Object.keys(defaults)) {
    if (isEventKey(key) !== (scope === "event")) continue;
    if (!f.has(key))
      return {
        status: "error",
        message: "Thiếu thông tin cấu hình. Vui lòng tải lại trang.",
      };
    const v = val(f, key);
    if (key === "music_url") {
      const tracks = parsePlaylist(v);
      if (tracks.length > 30 || tracks.some((url) => !validMusicUrl(url)))
        return {
          status: "error",
          message:
            "Nhập tối đa 30 đường dẫn nhạc /music/...mp3 hoặc HTTPS, mỗi dòng một đường dẫn.",
        };
      data[key] = tracks.join("\n");
      continue;
    }
    if (key.endsWith("_url") && v && !/^https:\/\//i.test(v))
      return { status: "error", message: "URL phải bắt đầu bằng https://." };
    if (
      key.endsWith("_time") &&
      v &&
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)
    )
      return { status: "error", message: "Ngày giờ không hợp lệ." };
    data[key] = v;
  }
  if (scope === "common" && (!data.groom || !data.bride))
    return { status: "error", message: "Vui lòng nhập tên cô dâu và chú rể." };
  try {
    const { data: saved, error } =
      scope === "event"
        ? await c
            .from("wedding_events")
            .update(data)
            .eq("side", side)
            .select("side")
            .single()
        : await c
            .from("wedding_settings")
            .update(data)
            .eq("id", 1)
            .select("id")
            .single();
    if (error || !saved) {
      console.error("saveSettings:", error?.code);
      return {
        status: "error",
        message: "Không thể lưu thông tin. Vui lòng thử lại.",
      };
    }
  } catch {
    return {
      status: "error",
      message: "Không thể kết nối database. Vui lòng thử lại.",
    };
  }
  refresh();
  return {
    status: "success",
    message: "Đã lưu thông tin đám cưới thành công!",
  };
}
export async function addPhoto(f: FormData) {
  const { c } = await guard();
  const url = val(f, "url"),
    caption = val(f, "caption"),
    position = Number(val(f, "position") || 0);
  if (!/^https:\/\//i.test(url) || !Number.isSafeInteger(position))
    throw Error("Thông tin ảnh không hợp lệ");
  const { error } = await c
    .from("wedding_photos")
    .insert({ url, caption, position });
  if (error) throw Error("Không thể thêm ảnh");
  refresh();
}
export async function editPhoto(f: FormData) {
  const { c } = await guard();
  const position = Number(val(f, "position"));
  if (!Number.isSafeInteger(position)) throw Error("Thứ tự không hợp lệ");
  const { error } = await c
    .from("wedding_photos")
    .update({ position, caption: val(f, "caption") })
    .eq("id", val(f, "id"));
  if (error) throw Error("Không thể cập nhật ảnh");
  refresh();
}
export async function deletePhoto(f: FormData) {
  const { c } = await guard();
  const { error } = await c
    .from("wedding_photos")
    .delete()
    .eq("id", val(f, "id"));
  if (error) throw Error("Không thể xóa ảnh");
  refresh();
}
export async function deleteWish(f: FormData) {
  const { c, side } = await guard();
  const { data, error } = await c
    .from("wedding_wishes")
    .delete()
    .eq("id", val(f, "id"))
    .eq("side", side)
    .select("id")
    .single();
  if (error || !data) throw Error("Không thể xóa lời chúc");
  refresh();
}
