'use server';
import { admin, db, wedding } from '@/lib/db';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { slideStyles, type SlideStyle } from '@/lib/slideshow';
import type { Photo } from '@/lib/types';
export async function saveSlideshow(form: FormData) {
 const user=await admin();if(!user)redirect('/admin/login');
 const {photos}=await wedding(user.side);
 const allowed=new Set((photos as Photo[]).map(p=>p.id));
 const seconds=Number(form.get('seconds'));
 if(!Number.isInteger(seconds)||seconds<2||seconds>60)throw new Error('Thời gian phải từ 2 đến 60 giây.');
 const style=String(form.get("style")) as SlideStyle;
 if(!slideStyles.includes(style))throw new Error("Phong cách không hợp lệ.");
 const config={style,seconds,shuffle:form.has('shuffle'),showNames:form.has('showNames'),showDate:form.has('showDate'),music:form.has('music'),photoIds:form.get('source')==='selected'?[...new Set(form.getAll('photoIds').map(String).filter(id=>allowed.has(id)))]:[]};
 if(form.get('source')==='selected'&&!config.photoIds.length)throw new Error('Vui lòng chọn ít nhất một ảnh.');
 const {error}=await db().from('wedding_slideshow').upsert({id:1,config});if(error)throw new Error('Không thể lưu cấu hình.');
 revalidatePath('/slideshow');revalidatePath('/admin/slideshow');redirect('/admin/slideshow?saved=1');
}
