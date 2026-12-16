"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import {
  MUSIC_BUCKET, MAX_MUSIC_BYTES, MAX_TITLE, MAX_TRACKS,
  type MusicResult, type MusicSnapshot, type MusicTrack,
} from "@/lib/music-admin";
import { prepareMusicUpload, finishMusicUpload, updateMusic } from "./actions";
import styles from "./music.module.css";

type PendingFile = { path: string; name: string };
type Notice = { ok: boolean; message: string };

export default function MusicManager({ initial }: { initial: MusicSnapshot }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [progress, setProgress] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<PendingFile[]>([]);
  const input = useRef<HTMLInputElement>(null);

  function begin() {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setNotice(null);
    return true;
  }
  function end() {
    running.current = false;
    setBusy(false);
    setProgress("");
  }
  function apply(result: MusicResult) {
    if (result.snapshot) setSnapshot(result.snapshot);
    setNotice({ ok: result.ok, message: result.message });
  }

  async function upload(files: File[]) {
    if (!files.length || !begin()) return;
    const failures: string[] = [];
    let added = 0;
    try {
      const client = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
      );
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress(`Đang xử lý ${i + 1}/${files.length}: ${file.name}`);
        if (!/\.mp3$/i.test(file.name) || file.size <= 0 || file.size > MAX_MUSIC_BYTES) {
          failures.push(`${file.name}: chỉ nhận MP3 tối đa 15 MB.`);
          continue;
        }
        try {
          const ticket = await prepareMusicUpload(file.name, file.size);
          if (!ticket.ok) {
            failures.push(`${file.name}: ${ticket.message}`);
            continue;
          }
          // File đi thẳng từ trình duyệt đến Supabase, không qua Vercel.
          const { error } = await client.storage.from(MUSIC_BUCKET)
            .uploadToSignedUrl(ticket.path, ticket.token,
              new File([file], file.name, { type: "audio/mpeg" }),
              { contentType: "audio/mpeg", cacheControl: "86400" });
          if (error) {
            failures.push(`${file.name}: tải lên thất bại. Hãy chọn lại file.`);
            continue;
          }
          // Giữ thông tin để có thể thử xác nhận lại mà không tải file lần nữa.
          const pending = { path: ticket.path, name: file.name };
          setUnconfirmed(prev => [...prev, pending]);
          const result = await finishMusicUpload(ticket.path, file.name);
          if (result.snapshot) setSnapshot(result.snapshot);
          if (result.ok) {
            added++;
            setUnconfirmed(prev => prev.filter(p => p.path !== ticket.path));
          } else failures.push(`${file.name}: ${result.message}`);
        } catch {
          failures.push(`${file.name}: có lỗi kết nối, vui lòng kiểm tra lại.`);
        }
      }
      setNotice({
        ok: failures.length === 0,
        message: [`Đã thêm ${added}/${files.length} bài hát.`, ...failures].join("\n"),
      });
    } catch {
      setNotice({ ok: false, message: "Không thể kết nối Supabase Storage." });
    } finally {
      end();
    }
  }

  async function retry(file: PendingFile) {
    if (!begin()) return;
    try {
      const result = await finishMusicUpload(file.path, file.name);
      apply(result);
      if (result.ok) setUnconfirmed(prev => prev.filter(p => p.path !== file.path));
    } catch {
      setNotice({ ok: false, message: "Không thể lưu bài hát. Vui lòng thử lại." });
    } finally { end(); }
  }

  async function change(track: MusicTrack, operation: "rename" | "up" | "down" | "delete") {
    if (busy) return;
    if (operation === "delete" && !window.confirm(`Xóa “${track.title}” khỏi danh sách nhạc chung?`)) return;
    if (!begin()) return;
    try {
      const result = await updateMusic(snapshot.revision, track.url, operation, title);
      apply(result);
      if (result.ok && operation === "rename") setEditing(null);
      if (result.ok && operation === "delete") {
        if (preview === track.url) setPreview(null);
        if (editing === track.url) setEditing(null);
      }
      if (!result.ok && result.snapshot) setEditing(null);
    } catch {
      setNotice({ ok: false, message: "Không thể lưu thay đổi. Vui lòng thử lại." });
    } finally { end(); }
  }

  return (
    <section className="admin-panel">
      <div className={styles.heading}>
        <div>
          <h2>Danh sách bài hát</h2>
          <p className="small">Dùng chung cho hai thiệp và trình chiếu ảnh cưới.</p>
        </div>
        <span className={styles.count}>{snapshot.tracks.length} / {MAX_TRACKS} bài</span>
      </div>

      <div className={styles.upload}>
        <div>
          <strong>Thêm nhạc từ thiết bị</strong>
          <p className="small">Chọn một hoặc nhiều file MP3, tối đa 15 MB/file. Khuyến nghị MP3 128–160 kbps để phát nhanh. File được thêm vào cuối danh sách.</p>
        </div>
        <input ref={input} type="file" accept=".mp3,audio/mpeg" multiple hidden
          onChange={e => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = "";
            void upload(files);
          }}
        />
        <button type="button" className="primary" disabled={busy || snapshot.tracks.length >= MAX_TRACKS}
          onClick={() => input.current?.click()}>+ Tải nhạc lên</button>
      </div>

      {progress && <div className={styles.progress} role="status">
        <progress aria-label="Đang tải nhạc" /> <span>{progress}</span>
      </div>}
      {notice && <p className={`${styles.notice} ${notice.ok ? styles.success : styles.error}`}
        role={notice.ok ? "status" : "alert"}>{notice.message}</p>}
      {unconfirmed.map(file => <div key={file.path} className={styles.retry}>
        <span>{file.name} — đã tải lên, chưa thêm vào playlist.</span>
        <button type="button" className="outline" disabled={busy} onClick={() => void retry(file)}>Thử lưu lại</button>
      </div>)}

      {snapshot.tracks.length > 0 ? (
        <ol className={styles.list}>
          {snapshot.tracks.map((track, i) => (
            <li key={track.url} className={styles.track}>
              <span className={styles.position}>{i + 1}</span>
              <div className={styles.info}>
                {editing === track.url ? (
                  <form className={styles.edit} onSubmit={e => { e.preventDefault(); void change(track, "rename"); }}>
                    <input aria-label="Tên bài hát" value={title} maxLength={MAX_TITLE} required
                      disabled={busy} autoFocus onChange={e => setTitle(e.target.value)} />
                    <div className={styles.actions}>
                      <button type="submit" className="primary" disabled={busy || !title.trim()}>Lưu tên</button>
                      <button type="button" className="outline" disabled={busy} onClick={() => setEditing(null)}>Hủy</button>
                    </div>
                  </form>
                ) : <strong className={styles.title}>{track.title}</strong>}
                {preview === track.url && <audio key={track.url} className={styles.audio} src={track.url} controls autoPlay preload="metadata" />}
              </div>
              <div className={styles.actions}>
                <button type="button" className="outline" aria-label={preview === track.url ? "Đóng nghe thử" : `Nghe thử ${track.title}`}
                  title="Nghe thử" onClick={() => setPreview(p => p === track.url ? null : track.url)}>{preview === track.url ? "■" : "▶"}</button>
                <button type="button" className="outline" title="Lên trên" aria-label={`Đưa ${track.title} lên`}
                  disabled={busy || i === 0} onClick={() => void change(track, "up")}>↑</button>
                <button type="button" className="outline" title="Xuống dưới" aria-label={`Đưa ${track.title} xuống`}
                  disabled={busy || i === snapshot.tracks.length - 1} onClick={() => void change(track, "down")}>↓</button>
                <button type="button" className="outline" disabled={busy} onClick={() => { setEditing(track.url); setTitle(track.title); }}>Đổi tên</button>
                <button type="button" className={`outline ${styles.delete}`} disabled={busy}
                  onClick={() => void change(track, "delete")}>Xóa</button>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className={styles.empty}>Chưa có bài hát. Tải nhạc lên để bắt đầu.</p>}
      <p className="small">Nhạc phát từ trên xuống và lặp lại. Mỗi thao tác được tự động lưu; mở lại thiệp hoặc trình chiếu để cập nhật.</p>
    </section>
  );
}
