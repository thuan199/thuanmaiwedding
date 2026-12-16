import "server-only";
import { db } from "@/lib/db";
import { parsePlaylist, trackName } from "@/lib/music-playlist";
import type { MusicSnapshot } from "@/lib/music-admin";

export async function readMusic(): Promise<MusicSnapshot> {
  const { data, error } = await db()
    .from("wedding_settings")
    .select("music_url,music_titles,music_revision")
    .eq("id", 1)
    .single();
  if (error || !data) throw new Error("Không thể tải danh sách nhạc. Kiểm tra SQL V2.7.");
  return {
    revision: data.music_revision,
    tracks: parsePlaylist(data.music_url || "").map(url => ({
      url,
      title: trackName(url, data.music_titles),
    })),
  };
}
