"use client";
import { useState } from "react";
import type { Settings } from "@/lib/types";
export default function CopyInvitation({token,name,settings}: {token:string;name:string;settings:Settings}) {
  const [done,setDone] = useState(false);
  async function copy() {
    const raw = settings.reception_time;
    const date = raw ? new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(raw) ? raw + "+07:00" : raw) : null;
    const when = date && !isNaN(date.getTime()) ? date.toLocaleString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh", dateStyle:"full", timeStyle:"short"}) : "";
    const couple = [settings.groom, settings.bride].map(n => n.trim().split(/\s+/).slice(-2).join(" ")).join(" & ");
    const message = [`Thân mời ${name} đến chung vui cùng ${couple} trong ngày trọng đại của chúng mình!`, when, settings.reception_address, "Thiệp mời dành riêng cho bạn:", window.location.origin + "/i/" + token, "Rất mong được gặp bạn!"].filter(Boolean).join("\n");
    try { await navigator.clipboard.writeText(message); setDone(true); setTimeout(() => setDone(false), 2000); } catch { window.prompt("Sao chép lời mời", message); }
  }
  return <button type="button" className="outline" onClick={copy}>{done ? "Đã sao chép" : "Sao chép lời mời"}</button>;
}
