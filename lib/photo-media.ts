// Public display metadata only. Original file info is never sent to the public invitation.
import type { Photo } from "./types";

export const PHOTO_BUCKET = "wedding-photos";
export const ORIGINAL_BUCKET = "wedding-photo-originals";
export const MAX_ORIGINAL_BYTES = 30 * 1024 * 1024;
export const MAX_DISPLAY_BYTES = 8 * 1024 * 1024;
export const PREVIEW_EDGE = 1200;
export const DISPLAY_EDGE = 2560;
export const MAX_PHOTOS = 300;

export const imageTypes = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
export type ImageExtension = keyof typeof imageTypes;
// Both public variants of an upload use the same real image format.
export type PhotoDisplayFormat = "webp" | "jpg";
export const displayImageTypes = { webp: "image/webp", jpg: "image/jpeg" } as const;
export function isPhotoDisplayFormat(value: unknown): value is PhotoDisplayFormat {
  return value === "webp" || value === "jpg";
}
export function photoVariantName(kind: "preview" | "display", format: PhotoDisplayFormat) {
  return kind + "." + format;
}
export const photoUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const photoFolder = (userId: string, id: string) => `photos/${userId}/${id}`;

export function extension(name: string): ImageExtension | null {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  return Object.prototype.hasOwnProperty.call(imageTypes, ext) ? ext as ImageExtension : null;
}
export function previewUrl(photo: Photo): string {
  return photo.thumbnail_url || photo.url;
}
export function scaledWidth(width: number, height: number, edge: number) {
  return Math.max(1, Math.round(width * Math.min(1, edge / Math.max(width, height))));
}
export function photoSrcSet(photo: Photo): string | undefined {
  if (!photo.thumbnail_url || !photo.width || !photo.height) return undefined;
  const small = scaledWidth(photo.width, photo.height, PREVIEW_EDGE);
  const large = scaledWidth(photo.width, photo.height, DISPLAY_EDGE);
  // Do not repeat the same width descriptor for small originals.
  return large > small ? `${photo.thumbnail_url} ${small}w, ${photo.url} ${large}w` : undefined;
}

export type PhotoUploadTicket = {
  id: string; items: { bucket: string; path: string; token: string; kind: "preview" | "display" | "original" }[];
};
export type PhotoOperation = { ok: boolean; message: string };
