"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { admin, db } from "@/lib/db";
import {
  MUSIC_BUCKET, MAX_MUSIC_BYTES, MAX_TRACKS, MAX_TITLE, fileTitle,
  type MusicResult, type MusicSnapshot, type MusicTrack,
} from "@/lib/music-admin";
import { readMusic } from "./data";

const fail = (message: string, snapshot?: MusicSnapshot): MusicResult =>
  ({ ok: false, message, ...(snapshot ? { snapshot } : {}) });

function refresh() {
  revalidatePath("/admin/music");
  revalidatePath("/admin/slideshow");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/groom");
  revalidatePath("/bride");
  revalidatePath("/i/[token]", "page");
  revalidatePath("/slideshow");
}

// Optimistic locking: tránh ghi đè playlist khi hai người cùng chỉnh.
async function store(snapshot: MusicSnapshot, tracks: MusicTrack[]) {
  const { data, error } = await db().from("wedding_settings")
    .update({
      music_url: tracks.map(t => t.url).join("\n"),
      music_titles: Object.fromEntries(tracks.map(t => [t.url, t.title])),
      music_revision: snapshot.revision + 1,
    })
    .eq("id", 1).eq("music_revision", snapshot.revision)
    .select("music_revision").maybeSingle();
  if (error) throw new Error("Không thể lưu playlist.");
  return data ? { tracks, revision: snapshot.revision + 1 } : null;
}

const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const managedPath = new RegExp("^tracks/(" + uuid + ")/" + uuid + "\\.mp3$");

function validTitle(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
    && value.trim().length <= MAX_TITLE && !/[\r\n]/.test(value);
}

type UploadTicket = { ok: true; path: string; token: string } | { ok: false; message: string };

export async function prepareMusicUpload(name: unknown, size: unknown): Promise<UploadTicket> {
  const user = await admin();
  if (!user) return { ok: false, message: "Vui lòng đăng nhập lại." };
  if (typeof name !== "string" || name.length > 300 || !/\.mp3$/i.test(name) ||
      typeof size !== "number" || !Number.isInteger(size) || size < 1 || size > MAX_MUSIC_BYTES)
    return { ok: false, message: "Chỉ hỗ trợ MP3 từ 1 byte đến 15 MB." };
  try {
    const snapshot = await readMusic();
    if (snapshot.tracks.length >= MAX_TRACKS)
      return { ok: false, message: "Playlist đã đủ 30 bài." };
    const path = `tracks/${user.id}/${randomUUID()}.mp3`;
    const { data, error } = await db().storage.from(MUSIC_BUCKET).createSignedUploadUrl(path);
    if (error || !data) return { ok: false, message: "Không thể tạo phiên tải lên. Kiểm tra bucket wedding-music." };
    return { ok: true, path, token: data.token };
  } catch {
    return { ok: false, message: "Không thể chuẩn bị tải nhạc. Kiểm tra SQL V2.7." };
  }
}

export async function finishMusicUpload(path: unknown, name: unknown): Promise<MusicResult> {
  const user = await admin();
  if (!user) return fail("Vui lòng đăng nhập lại.");
  if (typeof path !== "string" || managedPath.exec(path)?.[1] !== user.id ||
      typeof name !== "string" || name.length > 300 || !/\.mp3$/i.test(name))
    return fail("Thông tin tải lên không hợp lệ.");
  const bucket = db().storage.from(MUSIC_BUCKET);
  const url = bucket.getPublicUrl(path).data.publicUrl;
  try {
    // Xác minh object tồn tại và nằm đúng giới hạn trước khi đưa vào playlist.
    const folder = path.slice(0, path.lastIndexOf("/"));
    const file = path.slice(path.lastIndexOf("/") + 1);
    const { data, error } = await bucket.list(folder, { search: file, limit: 10 });
    const object = data?.find(x => x.name === file);
    const size = Number(object?.metadata?.size);
    if (error || !object || !Number.isFinite(size) || size < 1 || size > MAX_MUSIC_BYTES)
      return fail("Chưa tìm thấy file MP3 hợp lệ trong Storage.");
    for (let attempt = 0; attempt < 4; attempt++) {
      const snapshot = await readMusic();
      if (snapshot.tracks.some(t => t.url === url))
        return { ok: true, message: "Bài hát đã được thêm.", snapshot };
      if (snapshot.tracks.length >= MAX_TRACKS)
        return fail("Playlist đã đủ 30 bài.", snapshot);
      const saved = await store(snapshot, [...snapshot.tracks, { url, title: fileTitle(name) }]);
      if (saved) {
        refresh();
        return { ok: true, message: "Đã tải và thêm bài hát.", snapshot: saved };
      }
    }
    return fail("Playlist đang được chỉnh sửa. Hãy thử lưu lại.", await readMusic());
  } catch {
    return fail("File đã tải lên nhưng chưa xác nhận được playlist. Hãy thử lưu lại.");
  }
}

export async function updateMusic(
  revision: unknown, url: unknown, operation: unknown, title?: unknown,
): Promise<MusicResult> {
  if (!(await admin())) return fail("Vui lòng đăng nhập lại.");
  if (typeof revision !== "number" || !Number.isInteger(revision) ||
      typeof url !== "string" || typeof operation !== "string" || !["rename", "up", "down", "delete"].includes(operation))
    return fail("Yêu cầu không hợp lệ.");
  try {
    const snapshot = await readMusic();
    if (revision !== snapshot.revision)
      return fail("Playlist vừa được người khác cập nhật. Danh sách đã được làm mới.", snapshot);
    const tracks = [...snapshot.tracks];
    const index = tracks.findIndex(t => t.url === url);
    if (index < 0) return fail("Không tìm thấy bài hát.", snapshot);
    if (operation === "rename") {
      if (!validTitle(title)) return fail("Tên bài hát phải có từ 1 đến 150 ký tự.");
      tracks[index] = { ...tracks[index], title: title.trim() };
    } else if (operation === "delete") {
      tracks.splice(index, 1);
    } else {
      const next = index + (operation === "up" ? -1 : 1);
      if (next < 0 || next >= tracks.length) return fail("Không thể di chuyển thêm.", snapshot);
      [tracks[index], tracks[next]] = [tracks[next], tracks[index]];
    }
    const saved = await store(snapshot, tracks);
    if (!saved) return fail("Playlist vừa thay đổi. Vui lòng thao tác lại.", await readMusic());
    refresh();
    let message = operation === "delete" ? "Đã xóa bài hát." : "Đã lưu playlist.";
    // Chỉ xóa vật lý file do V2.7 quản lý. Không xóa file public/ hay URL bên ngoài.
    if (operation === "delete") {
      const bucket = db().storage.from(MUSIC_BUCKET);
      const base = bucket.getPublicUrl("").data.publicUrl.replace(/\/?$/, "/");
      if (url.startsWith(base)) {
        const path = url.slice(base.length);
        if (managedPath.test(path)) {
          try {
            const { error } = await bucket.remove([path]);
            if (error) message = "Đã xóa khỏi playlist; chưa xóa được file trong Storage.";
          } catch {
            message = "Đã xóa khỏi playlist; chưa xóa được file trong Storage.";
          }
        }
      }
    }
    return { ok: true, message, snapshot: saved };
  } catch {
    return fail("Không thể cập nhật playlist. Vui lòng thử lại.");
  }
}
