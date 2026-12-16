import { wedding } from "@/lib/db";
import { slideshowConfig } from "@/lib/slideshow";
import { parsePlaylist, validMusicUrl } from "@/lib/music-playlist";
import type { Photo } from "@/lib/types";
import Slideshow from "./slideshow";
export const dynamic = "force-dynamic";
export const metadata = { title: "Thuần & Mai | Wedding Gallery" };
export default async function Page() {
  const [{ settings, photos }, config] = await Promise.all([
    wedding("groom"),
    slideshowConfig(),
  ]);
  const all = (photos as Photo[]).filter((p) => p.url);
  const selected = config.photoIds.length
    ? all.filter((p) => config.photoIds.includes(p.id))
    : all;
  const images = selected.length
    ? selected.map((p) => p.url)
    : [settings.cover_url].filter(Boolean);
  const short = (s: string) => s.trim().split(/\s+/).slice(-2).join(" ");
  const date = new Date(settings.reception_time);
  return (
    <Slideshow
      images={images}
      names={`${short(settings.groom)} & ${short(settings.bride)}`}
      date={
        Number.isNaN(date.getTime())
          ? ""
          : date
              .toLocaleDateString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })
              .replaceAll("/", " . ")
      }
      config={config}
      tracks={parsePlaylist(settings.music_url || "").filter(validMusicUrl)}
    />
  );
}
