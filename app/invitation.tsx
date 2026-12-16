"use client";
import FitName from "./fit-name";
import { useWeddingMusic } from "./music-player";
import { previewUrl, photoSrcSet } from "@/lib/photo-media";
import nameStyles from "./fit-name.module.css";
import { WeddingCalendar, WeddingExtras } from "./wedding-extras";
import { lunarDate } from "@/lib/lunar";
import { useEffect, useRef, useState } from "react";
import {
  defaults,
  type Settings,
  type Photo,
  type Guest,
  type Side,
} from "@/lib/types";
import {
  languages,
  translate,
  isLanguage,
  type Language,
  type TextKey,
} from "@/lib/invitation-i18n";
// The cover, hero and footer use short names; the ceremony uses full names.
function shortName(fullName: string): string {
  return fullName.trim().split(/\s+/).slice(-2).join(" ");
}
const safe = (url: string) => (/^https:\/\//i.test(url) ? url : undefined);
function dateText(value: string, lang: Language) {
  const date = new Date(value + "+07:00");
  return value && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : lang, {
        dateStyle: "full",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date)
    : translate(lang, "datePending");
}
function timeText(value: string, lang: Language) {
  return value ? value.slice(11, 16) : translate(lang, "pending");
}
function CeremonyDate({ value, lang }: { value: string; lang: Language }) {
  const date = new Date(value + "+07:00");
  if (!value || !Number.isFinite(date.getTime())) {
    return <p>{translate(lang, "datePending")}</p>;
  }
  const timeZone = "Asia/Ho_Chi_Minh";
  const weekday = new Intl.DateTimeFormat(lang, {
    weekday: "long",
    timeZone,
  }).format(date);
  const day = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    timeZone,
  }).format(date);
  const month = new Intl.DateTimeFormat(lang, {
    month: "long",
    timeZone,
  }).format(date);
  const year = new Intl.DateTimeFormat(lang, {
    year: "numeric",
    timeZone,
  }).format(date);
  const lunar = lunarDate(value);
  let lunarText = "";
  if (lunar) {
    const stems = [
      "Giáp",
      "Ất",
      "Bính",
      "Đinh",
      "Mậu",
      "Kỷ",
      "Canh",
      "Tân",
      "Nhâm",
      "Quý",
    ];
    const branches = [
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
    ];
    const animals = [
      "Rat",
      "Ox",
      "Tiger",
      "Cat",
      "Dragon",
      "Snake",
      "Horse",
      "Goat",
      "Monkey",
      "Rooster",
      "Dog",
      "Pig",
    ];
    const stem = (lunar.year + 6) % 10;
    const branch = (lunar.year + 8) % 12;
    const cnYear =
      "甲乙丙丁戊己庚辛壬癸"[stem] + "子丑寅卯辰巳午未申酉戌亥"[branch];
    if (lang === "vi") {
      lunarText = `Tức ngày ${lunar.day} tháng ${lunar.month}${lunar.leap ? " nhuận" : ""} năm ${stems[stem]} ${branches[branch]}`;
    } else if (lang === "en") {
      lunarText = `Vietnamese lunar date: day ${lunar.day}, month ${lunar.month}${lunar.leap ? " (leap)" : ""}, ${lunar.year} · Year of the ${animals[branch]}`;
    } else {
      const nums = [
        "",
        "一",
        "二",
        "三",
        "四",
        "五",
        "六",
        "七",
        "八",
        "九",
        "十",
      ];
      const cnNum = (n: number) =>
        n <= 10
          ? nums[n]
          : n < 20
            ? "十" + nums[n - 10]
            : nums[Math.floor(n / 10)] + "十" + nums[n % 10];
      const cnDay =
        lunar.day <= 10
          ? "初" + cnNum(lunar.day)
          : lunar.day > 20 && lunar.day < 30
            ? "廿" + nums[lunar.day - 20]
            : cnNum(lunar.day);
      lunarText = `${lang === "zh-TW" ? "越南農曆" : "越南农历"}：${cnYear}年${lunar.leap ? (lang === "zh-TW" ? "閏" : "闰") : ""}${cnNum(lunar.month)}月${cnDay}`;
    }
  }
  return (
    <>
      <p className="ceremony-clock">
        {translate(lang, "ceremonyAt")} {timeText(value, lang)} · {weekday}
      </p>
      <div className="ceremony-date-block">
        <span className="ceremony-day">{day}</span>
        <div className="ceremony-month-year">
          <span>{month}</span>
          <span>{year}</span>
        </div>
      </div>
      {lunarText && <p className="lunar-line ceremony-lunar">{lunarText}</p>}
    </>
  );
}
function Countdown({ date, lang }: { date: string; lang: Language }) {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!date) return;
    const update = () =>
      setSeconds(
        Math.max(
          0,
          Math.floor((new Date(date + "+07:00").getTime() - Date.now()) / 1000),
        ),
      );
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [date]);
  if (seconds === null) return null;
  const values = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  return (
    <div className="countdown">
      {values.map((n, i) => (
        <div key={i}>
          <strong>{String(n).padStart(2, "0")}</strong>
          <small>
            {translate(
              lang,
              (["days", "hours", "minutes", "seconds"] as const)[i],
            )}
          </small>
        </div>
      ))}
    </div>
  );
}
// V2.1 - Select a different wedding theme on each page load in this tab.
const weddingThemes = ["rice-green", "royal-blue", "azure-blue"] as const;
type WeddingTheme = (typeof weddingThemes)[number];
const weddingThemeKey = "wedding-last-theme";

function pickWeddingTheme(previous: string | null): WeddingTheme {
  const choices = weddingThemes.filter((theme) => theme !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

function useRandomWeddingTheme() {
  const selectedTheme = useRef<WeddingTheme | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const previousAttribute = root.getAttribute("data-wedding-theme");

    // Keep the same selection if React Strict Mode reruns this effect.
    if (selectedTheme.current === null) {
      let previous: string | null = null;
      try {
        previous = sessionStorage.getItem(weddingThemeKey);
      } catch {
        // Private mode or blocked storage: random selection still works.
      }

      selectedTheme.current = pickWeddingTheme(previous);

      try {
        sessionStorage.setItem(weddingThemeKey, selectedTheme.current);
      } catch {
        // Storage is optional; the selected theme is still applied below.
      }
    }

    root.setAttribute("data-wedding-theme", selectedTheme.current);

    // Do not carry the wedding theme into Admin on client-side navigation.
    return () => {
      if (previousAttribute === null) {
        root.removeAttribute("data-wedding-theme");
      } else {
        root.setAttribute("data-wedding-theme", previousAttribute);
      }
    };
  }, []);
}

export default function Invitation({
  settings: s,
  photos,
  guest,
  side,
}: {
  settings: Settings;
  photos: Photo[];
  side: Side;
  guest?: Pick<Guest, "guest_name" | "token" | "status" | "attendees">;
}) {
  useRandomWeddingTheme();
  const [opened, setOpened] = useState(false);
  const [lang, setLang] = useState<Language>("vi");
  const t = (key: TextKey) => translate(lang, key);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wedding-language");
      if (isLanguage(saved)) setLang(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = "vi";
    };
  }, [lang]);
  function chooseLanguage(value: Language) {
    setLang(value);
    try {
      localStorage.setItem("wedding-language", value);
    } catch {}
  }
  const languagePicker = (
    <nav className="language-picker" aria-label={t("language")}>
      {languages.map(([code, label]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => chooseLanguage(code)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
  const [status, setStatus] = useState(guest?.status ?? "pending");
  const [count, setCount] = useState(guest?.attendees || 1);
  const [notice, setNotice] = useState<"saved" | "failed" | "">("");
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const [albumPaused, setAlbumPaused] = useState(false);
  const albumRef = useRef<HTMLElement>(null);
  const [albumNear, setAlbumNear] = useState(false);
  const [albumVisible, setAlbumVisible] = useState(false);
  const [zoom, setZoom] = useState(false);
  const music = useWeddingMusic(s.music_url, lang, s.music_titles);
  const couple =
    side === "bride"
      ? ([
          {
            key: "bride",
            familyKey: "brideFamily",
            name: s.bride,
            family: s.bride_family,
            address: s.bride_family_address,
          },
          {
            key: "groom",
            familyKey: "groomFamily",
            name: s.groom,
            family: s.groom_family,
            address: s.groom_family_address,
          },
        ] as const)
      : ([
          {
            key: "groom",
            familyKey: "groomFamily",
            name: s.groom,
            family: s.groom_family,
            address: s.groom_family_address,
          },
          {
            key: "bride",
            familyKey: "brideFamily",
            name: s.bride,
            family: s.bride_family,
            address: s.bride_family_address,
          },
        ] as const);
  const [first, second] = couple;
  const name = guest?.guest_name ?? t("guest");
  const date = s.reception_time || s.ceremony_time;
  const images = photos.filter((p) => safe(p.url));
  const coverPhoto = photos.find(p => p.url === s.cover_url);
  // Defer album requests and autoplay until the guest scrolls near the album.
  useEffect(() => {
    if (!opened || !albumRef.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setAlbumNear(true); setAlbumVisible(true); return;
    }
    const element = albumRef.current;
    const near = new IntersectionObserver(([entry]) => setAlbumNear(entry.isIntersecting), {rootMargin:"250px"});
    const visible = new IntersectionObserver(([entry]) => setAlbumVisible(entry.isIntersecting), {threshold:0.1});
    near.observe(element); visible.observe(element);
    return () => { near.disconnect(); visible.disconnect(); };
  }, [opened]);
  useEffect(() => {
    if (
      !opened ||
      !albumVisible ||
      zoom ||
      albumPaused ||
      images.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % images.length);
      else setIndex((i) => i);
    }, 3500);
    const resume = () => {
      if (!document.hidden) {
        window.clearTimeout(timer);
        setIndex((i) => (i + 1) % images.length);
      }
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [opened, albumVisible, zoom, albumPaused, images.length, index]);
  const open = () => {
    music.start();
    setOpened(true);
    window.scrollTo(0, 0);
    if (guest)
      void fetch("/api/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: guest.token }),
      }).catch(() => {});
  };
  async function respond(next: "yes" | "no") {
    if (!guest || busy) return;
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: guest.token,
          status: next,
          attendees: next === "yes" ? count : 0,
        }),
      });
      if (!res.ok) throw Error();
      setStatus(next);
      setNotice("saved");
    } catch {
      setNotice("failed");
    } finally {
      setBusy(false);
    }
  }
  function move(d: number) {
    if (images.length > 1)
      setIndex((i) => (i + d + images.length) % images.length);
  }
  return (
    <>
      <div className="hearts" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 23) % 100}%`,
              animationDelay: `${i % 7}s`,
            }}
          >
            ♥
          </span>
        ))}
      </div>
      {music.audioElement}
      {!opened ? (
        <main className="cover">
          <section className="envelope">
            {languagePicker}
            <div className="seal">♡</div>
            <p className="eyebrow">{t("invite")}</p>
            <h2>{name}</h2>
            <h1 className="couple">
              <FitName>{shortName(first.name)}</FitName>
              <span>&amp;</span>
              <FitName>{shortName(second.name)}</FitName>
            </h1>
            <p className="date">{dateText(date, lang)}</p>
            <button className="primary wide" onClick={open}>
              {t("open")} <span>♡</span>
            </button>
          </section>
        </main>
      ) : (
        <main className="invitation">
          {languagePicker}
          <header className="hero">
            <div className={`names ${nameStyles.heroNames}`}>
              <div>
                <small>{t(first.key)}</small>
                <h2>
                  <FitName>{shortName(first.name)}</FitName>
                </h2>
              </div>
              <span aria-hidden="true">♡</span>
              <div>
                <small>{t(second.key)}</small>
                <h2>
                  <FitName>{shortName(second.name)}</FitName>
                </h2>
              </div>
            </div>
            {safe(s.cover_url) ? (
              <img className="portrait" src={coverPhoto ? previewUrl(coverPhoto) : s.cover_url}
                srcSet={coverPhoto ? photoSrcSet(coverPhoto) : undefined} sizes="(max-width: 460px) 85vw, 370px"
                decoding="async" fetchPriority="high" alt={t("portrait")} />
            ) : (
              <div className="portrait placeholder">
                <span>♡</span>
                <p>
                  {first.name} &amp; {second.name}
                </p>
                <small>{t("portraitPending")}</small>
              </div>
            )}
          </header>
          <section className="panel">
            <p className="eyebrow">{t("invite")}</p>
            <h2>{name}</h2>
            {guest ? (
              <>
                <label className="quantity">
                  {t("attendees")}{" "}
                  <select
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  >
                    {Array.from({ length: 20 }, (_, i) => (
                      <option key={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </label>
                <div className="buttons">
                  <button
                    disabled={busy}
                    className={status === "yes" ? "primary" : "outline"}
                    onClick={() => respond("yes")}
                  >
                    {t("yes")}
                  </button>
                  <button
                    disabled={busy}
                    className={status === "no" ? "primary" : "outline"}
                    onClick={() => respond("no")}
                  >
                    {t("no")}
                  </button>
                </div>
                <p className="small" role="status">
                  {t(
                    notice ||
                      (status === "pending"
                        ? "awaiting"
                        : status === "yes"
                          ? "confirmed"
                          : "declined"),
                  )}
                </p>
              </>
            ) : (
              <p className="small">{t("privateLink")}</p>
            )}
          </section>
          <section className="panel">
            <h3>{t("ceremony")}</h3>
            <div className="families">
              <div>
                <small>{t(first.familyKey)}</small>
                <p>{first.family || t("pending")}</p>
                {first.address?.trim() && (
                  <p className="family-address">{first.address}</p>
                )}
              </div>
              <div>
                <small>{t(second.familyKey)}</small>
                <p>{second.family || t("pending")}</p>
                {second.address?.trim() && (
                  <p className="family-address">{second.address}</p>
                )}
              </div>
            </div>
            <p className="small">
              {t(side === "bride" ? "brideAnnounce" : "announce")}
            </p>
            <h2 className="ceremony-couple">
              <FitName>{first.name}</FitName>
              <span>&amp;</span>
              <FitName>{second.name}</FitName>
            </h2>
            <h3>
              {!s.ceremony_title ||
              s.ceremony_title === defaults.ceremony_title ||
              (side === "bride" &&
                s.ceremony_title.toLocaleLowerCase("vi") === "lễ vu quy")
                ? t(side === "bride" ? "brideCeremonyTitle" : "ceremonyTitle")
                : s.ceremony_title}
            </h3>
            <p className="ceremony-address">
              {s.ceremony_address || t("venuePending")}
            </p>
            <CeremonyDate value={s.ceremony_time} lang={lang} />
          </section>
          <section className="album" ref={albumRef}>
            <h3>{t("album")}</h3>
            {images.length ? (
              <>
                <div
                  className="coverflow"
                  onTouchStart={(e) => {
                    touchStart.current = e.touches[0].clientX;
                  }}
                  onTouchEnd={(e) => {
                    if (touchStart.current === null) return;
                    const delta =
                      e.changedTouches[0].clientX - touchStart.current;
                    touchStart.current = null;
                    if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1);
                  }}
                  onTouchCancel={() => {
                    touchStart.current = null;
                  }}
                >
                  {images.map((photo, i) => {
                    const distance =
                      (i - index + images.length) % images.length;
                    const position =
                      distance === 0
                        ? "center"
                        : distance === 1
                          ? "right"
                          : distance === images.length - 1
                            ? "left"
                            : "hidden";
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        className={`coverflow-card ${position}`}
                        tabIndex={position === "center" ? 0 : -1}
                        aria-hidden={position === "hidden"}
                        onClick={() => {
                          if (position === "center") setZoom(true);
                          else setIndex(i);
                        }}
                      >
                        {albumNear && position !== "hidden" && (
                          <img
                            src={previewUrl(photo)}
                            alt={photo.caption || t("photo")}
                            draggable={false}
                            decoding="async"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="album-controls">
                  <button
                    className="outline"
                    onClick={() => move(-1)}
                    aria-label={t("previous")}
                  >
                    ‹
                  </button>
                  <span>
                    {index + 1} / {images.length}
                  </span>
                  <button
                    className="outline"
                    onClick={() => move(1)}
                    aria-label={t("next")}
                  >
                    ›
                  </button>
                  {images.length > 1 && (
                    <button
                      type="button"
                      className="outline album-pause"
                      aria-label={
                        lang === "vi"
                          ? albumPaused
                            ? "Phát tự động"
                            : "Tạm dừng"
                          : lang === "en"
                            ? albumPaused
                              ? "Play slideshow"
                              : "Pause slideshow"
                            : lang === "zh-TW"
                              ? albumPaused
                                ? "播放相簿"
                                : "暫停相簿"
                              : albumPaused
                                ? "播放相册"
                                : "暂停相册"
                      }
                      onClick={() => setAlbumPaused((v) => !v)}
                    >
                      {albumPaused ? "▶" : "Ⅱ"}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="small">{t("albumPending")}</p>
            )}
            {safe(s.album_url) && (
              <a
                className="outline link"
                href={s.album_url}
                target="_blank"
                rel="noreferrer"
              >
                {t("flickr")}
              </a>
            )}
          </section>
          <section className="panel">
            <h3>{t("reception")}</h3>
            <p className="eyebrow">{t("receptionTime")}</p>
            <div className="big-time">{timeText(s.reception_time, lang)}</div>
            <p>{dateText(s.reception_time, lang)}</p>

            <p className="eyebrow">{t("venue")}</p>

            <p
              className="reception-address"
              style={{
                fontSize: "14px",
                fontWeight: 350,
                color: "var(--deep)",
                lineHeight: 1.6,
                textAlign: "center",
                overflowWrap: "anywhere",
                whiteSpace: "pre-line",
                margin: "10px 0 28px",
              }}
            >
              <strong>{s.reception_address || t("venuePending")}</strong>
            </p>

            {s.reception_time && (
              <>
                <p className="eyebrow">{t("countdown")}</p>
                <Countdown date={s.reception_time} lang={lang} />
                <WeddingCalendar settings={s} lang={lang} side={side} />
              </>
            )}
          </section>
          {(s.map_embed_url.startsWith("https://www.google.com/maps/embed?") ||
            safe(s.map_url)) && (
            <section className="panel">
              <h3>{t("directionsTitle")}</h3>
              {s.map_embed_url.startsWith(
                "https://www.google.com/maps/embed?",
              ) && (
                <iframe
                  title={t("map")}
                  src={s.map_embed_url}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
              {safe(s.map_url) && (
                <a
                  className="primary link"
                  href={s.map_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("directions")} ↗
                </a>
              )}
            </section>
          )}
          <WeddingExtras settings={s} lang={lang} guest={guest} side={side} />
          <footer>
            <p>
              {!s.message || s.message === defaults.message
                ? t("message")
                : s.message}
            </p>
            <h2>
              <FitName>{`${shortName(first.name)} & ${shortName(second.name)}`}</FitName>
            </h2>
            <span>♡</span>
          </footer>
          {music.controls}
          {zoom && images.length > 0 && (
            <div
              className="lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={t("photo")}
            >
              <button className="close" onClick={() => setZoom(false)}>
                {t("close")} ×
              </button>
              <img
                src={images[index].url}
                decoding="async"
                alt={images[index].caption || t("photo")}
              />
              <div className="buttons">
                <button className="outline" onClick={() => move(-1)}>
                  ‹
                </button>
                <button className="outline" onClick={() => move(1)}>
                  ›
                </button>
              </div>
            </div>
          )}
        </main>
      )}
    </>
  );
}
