// Dùng chung giữa trình duyệt và server, không chứa khóa bí mật.
export const MUSIC_BUCKET = "wedding-music";
export const MAX_MUSIC_BYTES = 15 * 1024 * 1024;
export const MAX_TRACKS = 30;
export const MAX_TITLE = 150;

export type MusicTrack = { url: string; title: string };
export type MusicSnapshot = { tracks: MusicTrack[]; revision: number };
export type MusicResult =
  | { ok: true; message: string; snapshot: MusicSnapshot }
  | { ok: false; message: string; snapshot?: MusicSnapshot };

export function fileTitle(name: string): string {
  return name.replace(/\.mp3$/i, "").replace(/[_\s]+/g, " ").trim().slice(0, MAX_TITLE) || "Bài hát";
}
