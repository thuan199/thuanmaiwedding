export function parsePlaylist(value: string): string[] {
    return [
        ...new Set(
            value
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean)
        )
    ];
}

export function validMusicUrl(value: string): boolean {
    // Cho phép file nhạc trong thư mục public/music.
    if (/^\/music\/[a-zA-Z0-9_-]+\.mp3$/i.test(value)) {
        return true;
    }

    // Cho phép URL HTTPS bên ngoài.
    try {
        const url = new URL(value);

        return (
            url.protocol === 'https:' &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}

const songNames: Record<string, string> = {
  sugar: "Sugar",
  youarethereason: "You Are the Reason",
  riverflowsinyou: "River Flows In You",
  cantakemyeyesoffyou: "Can't Take My Eyes Off You",
  imyours: "I'm Yours",
  walkwithme: "Walk With Me",
};
export function trackName(url: string, titles?: Record<string, string>): string {
  const custom = titles && Object.prototype.hasOwnProperty.call(titles, url) ? titles[url] : undefined;
  if (typeof custom === "string" && custom.trim()) return custom.trim();
  let pathname = url;

  try {
    // Ho tro ca URL tuyet doi va duong dan tuong doi.
    pathname = new URL(url, "https://localhost").pathname;
  } catch {
    pathname = url.split(/[?#]/)[0];
  }

  const file = pathname.split("/").pop() || "";

  let name = file.replace(/\.[^.]+$/, "");

  try {
    name = decodeURIComponent(name);
  } catch {}

  const key = name.toLowerCase();
  return (Object.prototype.hasOwnProperty.call(songNames, key) ? songNames[key] : name.replace(/[_-]+/g, " ").trim()) || "MP3";
}
