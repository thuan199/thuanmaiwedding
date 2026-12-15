"use client";
import { useRef, useState } from "react";
import { parsePlaylist, validMusicUrl } from "@/lib/music-playlist";
import type { Language } from "@/lib/invitation-i18n";
import styles from "./music-player.module.css";

const labels = {
  vi: [
    "Nhạc nền",
    "Phát",
    "Tạm dừng",
    "Bài trước",
    "Bài tiếp",
    "Không phát được. Nhấn phát hoặc chuyển bài.",
  ],
  en: [
    "Music",
    "Play",
    "Pause",
    "Previous track",
    "Next track",
    "Unable to play. Retry or skip.",
  ],
  "zh-TW": [
    "背景音樂",
    "播放",
    "暫停",
    "上一首",
    "下一首",
    "無法播放，請重試或切換歌曲。",
  ],
  "zh-CN": [
    "背景音乐",
    "播放",
    "暂停",
    "上一首",
    "下一首",
    "无法播放，请重试或切换歌曲。",
  ],
};

const songNames: Record<string, string> = {
  sugar: "Sugar",
  youarethereason: "You Are the Reason",
  cantakemyeyesoffyou: "Can't Take My Eyes Off You",
  canttakemyeyesoffyou: "Can't Take My Eyes Off You",
  imyours: "I'm Yours",
  walkwithme: "Walk With Me",
};
function trackName(url: string): string {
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

  return songNames[name.toLowerCase()] || name.replace(/[_-]+/g, " ");
}
const listLabels = {
  vi: "Danh sách bài hát",
  en: "Playlist",
  "zh-TW": "播放清單",
  "zh-CN": "播放列表",
};

export function useWeddingMusic(value: string, lang: Language) {
  const tracks = parsePlaylist(value).filter(validMusicUrl);
  const audio = useRef<HTMLAudioElement>(null);
  const current = useRef(0);
  const attempt = useRef(0);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = labels[lang];

  function playTrack(next: number, restart = false) {
    const el = audio.current;
    if (!el || !tracks.length) return;
    const id = ++attempt.current;
    const target = (next + tracks.length) % tracks.length;
    current.current = target;
    setIndex(target);
    setFailed(false);
    // Assign src and call play synchronously inside the user's click.
    if (el.getAttribute("src") !== tracks[target]) el.src = tracks[target];
    else if (restart) el.currentTime = 0;
    void el.play().catch(() => {
      if (attempt.current === id) {
        setPlaying(false);
        setFailed(true);
      }
    });
  }
  function toggle() {
    if (audio.current && !audio.current.paused) {
      ++attempt.current;
      audio.current.pause();
    } else playTrack(current.current);
  }
  const audioElement =
    tracks.length > 0 ? (
      <audio
        ref={audio}
        preload="none"
        src={tracks[0]}
        onPlaying={() => {
          setPlaying(true);
          setFailed(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => playTrack(current.current + 1, true)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
    ) : null;
  const controls =
    tracks.length > 0 ? (
      <aside className={styles.player} aria-label={t[0]}>
        {expanded && (
          <div className={styles.panel}>
            <div className={styles.heading}>
              <strong>
                {listLabels[lang]} · {tracks.length}
              </strong>
              <button
                type="button"
                aria-label={
                  lang === "vi"
                    ? "Đóng"
                    : lang === "en"
                      ? "Close"
                      : lang === "zh-TW"
                        ? "關閉"
                        : "关闭"
                }
                onClick={() => setExpanded(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.nowPlaying}>
              {trackName(tracks[index] || tracks[0])}
            </div>
            <div className={styles.buttons}>
              <button
                type="button"
                aria-label={t[3]}
                disabled={tracks.length < 2}
                onClick={() => playTrack(current.current - 1, true)}
              >
                ⏮
              </button>
              <button
                type="button"
                aria-label={playing ? t[2] : t[1]}
                onClick={toggle}
              >
                {playing ? "Ⅱ" : "▶"}
              </button>
              <button
                type="button"
                aria-label={t[4]}
                disabled={tracks.length < 2}
                onClick={() => playTrack(current.current + 1, true)}
              >
                ⏭
              </button>
            </div>
            {failed && <small role="status">{t[5]}</small>}
            <div className={styles.trackList}>
              {tracks.map((url, i) => (
                <button
                  key={url}
                  type="button"
                  className={`${styles.track} ${i === index ? styles.active : ""}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => playTrack(i, i !== current.current)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span>{trackName(url)}</span>
                  <span aria-hidden="true">
                    {i === index && playing ? "♫" : "▶"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          className={styles.disc}
          aria-expanded={expanded}
          aria-label={t[0]}
          onClick={() => setExpanded((v) => !v)}
        >
          <span className={playing ? styles.spinning : undefined}>♫</span>
        </button>
      </aside>
    ) : null;
  return { audioElement, controls, start: () => playTrack(0) };
}
