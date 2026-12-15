"use client";
import { useEffect, useState } from "react";
import type { Language } from "@/lib/invitation-i18n";
import type { Settings, Guest, Side } from "@/lib/types";
import { lunarDate } from "@/lib/lunar";
const words = {
  vi: [
    "Âm lịch",
    "nhuận",
    "Thêm vào lịch",
    "Dress code",
    "Tự do",
    "Sổ lưu bút",
    "Lời chúc của bạn",
    "Gửi lời chúc",
    "Lời chúc đã được lưu!",
    "Chưa lưu được. Vui lòng thử lại.",
    "Chưa có lời chúc.",
    "Hộp quà mừng",
    "Nhấn để mở",
    "Thông tin quà mừng sẽ được cập nhật.",
    "Đóng",
    "Chú rể",
    "Cô dâu",
    "Tên và lời chúc sẽ được hiển thị công khai. Mỗi thiệp có một lời chúc; gửi lại sẽ cập nhật lời chúc cũ.",
    "Dùng link thiệp riêng để gửi lời chúc.",
    "Không thể tải lời chúc.",
    "Tải thêm lời chúc",
  ],
  en: [
    "Vietnamese lunar date",
    "leap",
    "Add to calendar",
    "Dress code",
    "Your choice",
    "Guestbook",
    "Your wishes",
    "Send wishes",
    "Your wishes have been saved!",
    "Could not save. Please try again.",
    "No wishes yet.",
    "Wedding gifts",
    "Tap to open",
    "Gift details coming soon.",
    "Close",
    "Groom",
    "Bride",
    "Your name and wishes will be public. One message per invitation; sending again updates it.",
    "Use your personal invitation link to send wishes.",
    "Could not load wishes.",
    "Load more wishes",
  ],
  "zh-TW": [
    "越南農曆",
    "閏",
    "加入行事曆",
    "服裝建議",
    "自由搭配",
    "祝福留言簿",
    "您的祝福",
    "送出祝福",
    "祝福已儲存！",
    "無法儲存，請再試一次。",
    "尚無留言。",
    "結婚賀禮",
    "點擊開啟",
    "賀禮資訊即將更新。",
    "關閉",
    "新郎",
    "新娘",
    "姓名及祝福將公開顯示。每份喜帖可留一則祝福，再次送出將更新留言。",
    "請使用專屬喜帖連結留言。",
    "無法載入留言。",
    "載入更多留言",
  ],
  "zh-CN": [
    "越南农历",
    "闰",
    "加入日历",
    "着装建议",
    "自由搭配",
    "祝福留言簿",
    "您的祝福",
    "发送祝福",
    "祝福已保存！",
    "无法保存，请重试。",
    "暂无留言。",
    "结婚贺礼",
    "点击打开",
    "贺礼信息即将更新。",
    "关闭",
    "新郎",
    "新娘",
    "姓名及祝福将公开显示。每份喜帖可留一条祝福，再次发送将更新留言。",
    "请使用专属喜帖链接留言。",
    "无法加载留言。",
    "加载更多留言",
  ],
} as const;
export function LunarLine({ date, lang }: { date: string; lang: Language }) {
  const l = lunarDate(date);
  if (!l) return null;
  const w = words[lang];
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
  return (
    <p className="lunar-line">
      {w[0]}: {l.day}/{l.month}/{l.year}
      {l.leap ? ` (${w[1]})` : ""}
      {lang === "vi"
        ? ` · ${stems[(l.year + 6) % 10]} ${branches[(l.year + 8) % 12]}`
        : ""}
    </p>
  );
}
const escapeIcs = (v: string) =>
  v
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
function downloadCalendar(s: Settings, side: Side) {
  const start = new Date(s.reception_time + "+07:00");
  if (!Number.isFinite(start.getTime())) return;
  const utc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Thuan Mai//Wedding//VI",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:wedding-${side}-${utc(start)}@thuanmaiwedding.vercel.app`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(start)}`,
    `SUMMARY:${escapeIcs((side === "bride" ? s.bride + " & " + s.groom : s.groom + " & " + s.bride) + " - Wedding")}`,
    `LOCATION:${escapeIcs(s.reception_address)}`,
    `DESCRIPTION:${escapeIcs(s.map_url)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/calendar;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "thuan-mai-wedding.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function WeddingCalendar({
  settings: s,
  lang,
  side,
}: {
  settings: Settings;
  lang: Language;
  side: Side;
}) {
  const [y, m, d] = s.reception_time.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const offset = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(),
    last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const fmt = new Intl.DateTimeFormat(lang, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }),
    dayFmt = new Intl.DateTimeFormat(lang, {
      weekday: "short",
      timeZone: "UTC",
    });
  return (
    <div className="wedding-calendar">
      <h4>{fmt.format(new Date(Date.UTC(y, m - 1, 1)))}</h4>
      <div className="calendar-grid">
        {Array.from({ length: 7 }, (_, i) => (
          <span className="weekday" key={"w" + i}>
            {dayFmt.format(new Date(Date.UTC(2024, 0, 7 + i)))}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={"e" + i} />
        ))}
        {Array.from({ length: last }, (_, i) => (
          <span
            key={i + 1}
            className={i + 1 === d ? "wedding-day" : ""}
            aria-current={i + 1 === d ? "date" : undefined}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <LunarLine date={s.reception_time} lang={lang} />
      <button
        type="button"
        className="outline"
        onClick={() => downloadCalendar(s, side)}
      >
        ▦ {words[lang][2]}
      </button>
    </div>
  );
}
type Wish = {
  id: string;
  display_name: string;
  message: string;
  created_at: string;
};
export function WeddingExtras({
  settings: s,
  lang,
  guest,
  side,
}: {
  settings: Settings;
  lang: Language;
  side: Side;
  guest?: Pick<Guest, "guest_name" | "token">;
}) {
  const w = words[lang];
  const nameLabel = {
    vi: "Tên của bạn",
    en: "Your name",
    "zh-TW": "您的姓名",
    "zh-CN": "您的姓名",
  }[lang];
  const privacy = {
    vi: "Tên và lời chúc sẽ hiển thị công khai.",
    en: "Your name and wishes will be public.",
    "zh-TW": "姓名及祝福將公開顯示。",
    "zh-CN": "姓名及祝福将公开显示。",
  }[lang];
  const slow = {
    vi: "Bạn gửi quá nhanh. Vui lòng thử lại sau.",
    en: "Too many requests. Please try again later.",
    "zh-TW": "留言過於頻繁，請稍後再試。",
    "zh-CN": "留言过于频繁，请稍后再试。",
  }[lang];
  const [name, setName] = useState("");
  const [wishes, setWishes] = useState<Wish[]>([]),
    [message, setMessage] = useState(""),
    [notice, setNotice] = useState<"saved" | "failed" | "slow" | "">(""),
    [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState(false),
    [busy, setBusy] = useState(false),
    [gift, setGift] = useState(false),
    [limit, setLimit] = useState(100);
  const showWeddingGift = false;
  async function load() {
    try {
      const r = await fetch("/api/wishes?side=" + side + "&limit=" + limit, {
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      setWishes(await r.json());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [limit, side]);
  async function submit() {
    if ((!guest && !name.trim()) || !message.trim() || busy) return;
    setBusy(true);
    setNotice("");
    try {
      const r = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          side,
          token: guest?.token,
          name: guest ? undefined : name.trim(),
          message,
        }),
      });
      if (r.status === 429) {
        setNotice("slow");
        return;
      }
      if (!r.ok) throw Error();
      setNotice("saved");
      setMessage("");
      await load();
    } catch {
      setNotice("failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="dress-code">
        <h3>{w[3]}</h3>
        <p>{w[4]}</p>
        <span className="dress-dot" aria-hidden="true" />
      </section>
      <section className="guestbook">
        <h3>{w[5]}</h3>
        {
          <form
            className="panel wish-form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <input
              aria-label={nameLabel}
              placeholder={nameLabel}
              value={guest?.guest_name ?? name}
              readOnly={!!guest}
              required
              maxLength={150}
              onChange={(e) => setName(e.target.value)}
            />
            <textarea
              aria-label={w[6]}
              placeholder={w[6]}
              value={message}
              maxLength={500}
              required
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="emoji-bar">
              {["❤️", "🥰", "😍", "🎉", "💍", "💐", "🥂", "🌸", "💕", "🫶"].map(
                (e) => (
                  <button
                    type="button"
                    key={e}
                    onClick={() =>
                      setMessage((v) => ((v + e).length <= 500 ? v + e : v))
                    }
                  >
                    {e}
                  </button>
                ),
              )}
            </div>
            <small>
              {message.length}/500 · {privacy}
            </small>
            <button
              className="primary"
              disabled={busy || !message.trim() || (!guest && !name.trim())}
            >
              {w[7]}
            </button>
            {notice && (
              <p role="status">
                {notice === "saved" ? w[8] : notice === "slow" ? slow : w[9]}
              </p>
            )}
          </form>
        }
        <div className="wishes-list" aria-live="polite">
          {loadError ? (
            <p>{w[19]}</p>
          ) : !loading && !wishes.length ? (
            <p className="small">{w[10]}</p>
          ) : (
            wishes.map((v) => (
              <article key={v.id} className="wish-card">
                <div>
                  <strong>{v.display_name}</strong>
                  <time dateTime={v.created_at}>
                    {new Intl.DateTimeFormat(lang, {
                      dateStyle: "short",
                      timeZone: "Asia/Ho_Chi_Minh",
                    }).format(new Date(v.created_at))}
                  </time>
                </div>
                <p>{v.message}</p>
              </article>
            ))
          )}
        </div>
        {wishes.length >= limit && limit < 1000 && (
          <button
            type="button"
            className="outline"
            onClick={() => setLimit((v) => v + 100)}
          >
            {w[20]}
          </button>
        )}
      </section>
      {showWeddingGift && (
        <section className="gift-section">
          <h3>{w[11]}</h3>
          <button
            type="button"
            className="gift-envelopes"
            onClick={() => setGift(true)}
            aria-label={w[11]}
          >
            <span>囍</span>
            <span>囍</span>
          </button>
          <p>{w[12]}</p>
        </section>
      )}

      {showWeddingGift && gift && (
        <div
          className="gift-modal"
          role="dialog"
          aria-modal="true"
          aria-label={w[11]}
          onClick={() => setGift(false)}
        >
          <section className="panel" onClick={(e) => e.stopPropagation()}>
            <h3>{w[11]}</h3>
            {[
              [w[15], s.groom, s.groom_qr_url, s.groom_bank_info],
              [w[16], s.bride, s.bride_qr_url, s.bride_bank_info],
            ]
              .slice()
              .sort((a, b) =>
                a[0] === (side === "bride" ? w[16] : w[15])
                  ? -1
                  : b[0] === (side === "bride" ? w[16] : w[15])
                    ? 1
                    : 0,
              )
              .filter((a) => /^https:\/\//i.test(a[2]))
              .map(([label, name, url, info]) => (
                <div className="gift-qr" key={label}>
                  <h4>
                    {label} · {name}
                  </h4>
                  <img src={url} alt={label + " QR"} />
                  <p>{info}</p>
                </div>
              ))}
            {!/^https:\/\//i.test(s.groom_qr_url) &&
              !/^https:\/\//i.test(s.bride_qr_url) && <p>{w[13]}</p>}
            <button className="outline" onClick={() => setGift(false)}>
              {w[14]} ×
            </button>
          </section>
        </div>
      )}
    </>
  );
}
