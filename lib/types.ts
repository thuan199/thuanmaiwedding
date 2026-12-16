export type Side = "groom" | "bride";
export const eventKeys = [
  "ceremony_title",
  "ceremony_time",
  "ceremony_address",
  "reception_time",
  "reception_address",
  "map_url",
  "map_embed_url",
  "message",
] as const;
export function isSide(value: unknown): value is Side {
  return value === "groom" || value === "bride";
}
export function isEventKey(key: string): boolean {
  return (eventKeys as readonly string[]).includes(key);
}

export type Settings = {
  groom: string;
  bride: string;
  groom_family: string;
  bride_family: string;
  groom_family_address: string;
  bride_family_address: string;
  ceremony_title: string;
  ceremony_time: string;
  ceremony_address: string;
  reception_time: string;
  reception_address: string;
  map_url: string;
  map_embed_url: string;
  cover_url: string;
  album_url: string;
  music_url: string;
  music_titles?: Record<string, string>;
  message: string;
  groom_qr_url: string;
  bride_qr_url: string;
  groom_bank_info: string;
  bride_bank_info: string;
};
export type Guest = {
  id: string;
  guest_name: string;
  guest_group: string;
  guest_note: string;
  sent_at: string | null;
  token: string;
  side: Side;
  status: "pending" | "yes" | "no";
  attendees: number;
  first_opened_at: string | null;
  responded_at: string | null;
  created_at: string;
};
export type Photo = {
  id: string;
  url: string;
  caption: string;
  position: number;
  thumbnail_url?: string | null;
  width?: number | null;
  height?: number | null;
  has_original?: boolean;
};
export const defaults: Settings = {
  groom: "Thuần",
  bride: "Mai",
  groom_family: "",
  bride_family: "",
  groom_family_address: "",
  bride_family_address: "",
  ceremony_title: "Lễ thành hôn",
  ceremony_time: "",
  ceremony_address: "",
  reception_time: "",
  reception_address: "",
  map_url: "",
  map_embed_url: "",
  cover_url: "",
  album_url: "",
  music_url: "",
  groom_qr_url: "",
  bride_qr_url: "",
  groom_bank_info: "",
  bride_bank_info: "",
  message:
    "Sự hiện diện của quý khách là niềm vinh hạnh của gia đình chúng tôi.",
};
