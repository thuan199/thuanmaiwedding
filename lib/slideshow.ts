import 'server-only';
import { db } from './db';
export type SlideStyle = "classic" | "cinematic" | "editorial" | "bento" | "adaptive";
export const slideStyles: SlideStyle[] = ["classic", "cinematic", "editorial", "bento", "adaptive"];
export type SlideConfig = { style: SlideStyle; seconds: number; shuffle: boolean; showNames: boolean; showDate: boolean; music: boolean; photoIds: string[] };
export const slideDefaults: SlideConfig = { style: "classic", seconds: 6, shuffle: false, showNames: true, showDate: true, music: false, photoIds: [] };
export async function slideshowConfig(): Promise<SlideConfig> {
 const { data, error } = await db().from('wedding_slideshow').select('config').eq('id',1).maybeSingle();
 if (error) throw new Error('Không thể tải cấu hình trình chiếu. Kiểm tra migration V2.5.');
 return { ...slideDefaults, ...data?.config };
}
