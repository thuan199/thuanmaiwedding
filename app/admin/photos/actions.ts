"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { admin, db } from "@/lib/db";
import {
  PHOTO_BUCKET, ORIGINAL_BUCKET, MAX_ORIGINAL_BYTES, MAX_DISPLAY_BYTES,
  MAX_PHOTOS, photoFolder, photoUuid, extension, isPhotoDisplayFormat, photoVariantName, displayImageTypes,
  type PhotoOperation, type PhotoUploadTicket,
} from "@/lib/photo-media";

const fail = (message: string): PhotoOperation => ({ ok: false, message });
const good = (message: string): PhotoOperation => ({ ok: true, message });

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/admin/slideshow");
  revalidatePath("/slideshow");
  revalidatePath("/");
  revalidatePath("/groom");
  revalidatePath("/bride");
  revalidatePath("/i/[token]", "page");
}

function validId(id: unknown): id is string {
  return typeof id === "string" && photoUuid.test(id);
}
function validFolder(folder: unknown): folder is string {
  if (typeof folder !== "string") return false;
  const parts=folder.split("/");
  return parts.length===3 && parts[0]==="photos" && validId(parts[1]) && validId(parts[2]);
}
function validName(name: unknown): name is string {
  return typeof name === "string" && name.length > 0 && name.length <= 300 &&
    !/[\r\n/\\\x00]/.test(name) && !!extension(name);
}
function safeHttps(url: unknown): url is string {
  if (typeof url !== "string" || url.length > 2000) return false;
  try { const u=new URL(url);return u.protocol==="https:" && !u.username && !u.password; }
  catch { return false; }
}

export async function preparePhotoUpload(name: unknown, bytes: unknown, keepOriginal: unknown, format: unknown = "webp"):
 Promise<{ok:true; ticket:PhotoUploadTicket}|{ok:false;message:string}> {
  const user = await admin();
  if (!user) return {ok:false,message:"Vui lòng đăng nhập lại."};
  if (!validName(name) || typeof bytes !== "number" || !Number.isInteger(bytes) ||
      bytes < 1 || bytes > MAX_ORIGINAL_BYTES || typeof keepOriginal !== "boolean" || !isPhotoDisplayFormat(format))
    return {ok:false,message:"Chỉ nhận JPG, PNG, WebP tối đa 30 MB."};
  try {
    const client=db();
    const {count,error}=await client.from("wedding_photos").select("id",{count:"exact",head:true});
    if(error || count===null) return {ok:false,message:"Không thể kiểm tra album."};
    if(count>=MAX_PHOTOS) return {ok:false,message:"Album đã đạt giới hạn 300 ảnh."};
    const id=randomUUID(), folder=photoFolder(user.id,id);
    const files: {bucket:string;path:string;kind:"preview"|"display"|"original"}[]=[
      {bucket:PHOTO_BUCKET,path:folder+"/"+photoVariantName("preview",format),kind:"preview"},
      {bucket:PHOTO_BUCKET,path:folder+"/"+photoVariantName("display",format),kind:"display"},
    ];
    if(keepOriginal) files.push({bucket:ORIGINAL_BUCKET,path:folder+"/original."+extension(name),kind:"original"});
    const items=await Promise.all(files.map(async f=>{
      const {data,error}=await client.storage.from(f.bucket).createSignedUploadUrl(f.path);
      if(error || !data) throw Error("signed upload");
      return {...f,token:data.token};
    }));
    return {ok:true,ticket:{id,items}};
  } catch {return {ok:false,message:"Không thể tạo phiên upload. Kiểm tra SQL V2.8 và Storage."};}
}

export async function finishPhotoUpload(id: unknown, name: unknown, width: unknown, height: unknown, keepOriginal: unknown, format: unknown = "webp"): Promise<PhotoOperation> {
  const user=await admin();
  if(!user) return fail("Vui lòng đăng nhập lại.");
  if(!validId(id)||!validName(name)||typeof keepOriginal!=="boolean"||!isPhotoDisplayFormat(format)||
    typeof width!=="number"||typeof height!=="number"||!Number.isInteger(width)||!Number.isInteger(height)||
    width<1||height<1||width>30000||height>30000) return fail("Thông tin ảnh không hợp lệ.");
  const folder=photoFolder(user.id,id);
  const client=db();
  const bucket=client.storage.from(PHOTO_BUCKET);
  const originalPath=keepOriginal?folder+"/original."+extension(name):null;
  try {
    const {data:existing,error:lookupError}=await client.from("wedding_photos").select("id,storage_folder").eq("id",id).maybeSingle();
    if(lookupError) return fail("Không thể kiểm tra ảnh. Kiểm tra SQL V2.8.");
    if(existing) return existing.storage_folder===folder?good("Ảnh đã được thêm."):fail("ID ảnh không hợp lệ.");
    const {data,error}=await bucket.list(folder,{limit:10});
    const goodObject=(file:string)=>{
      const object=data?.find(x=>x.name===file);
      const size=Number(object?.metadata?.size);
      const mime=object?.metadata?.mimetype;
      return Number.isFinite(size)&&size>0&&size<=MAX_DISPLAY_BYTES&&
        (!mime||mime===displayImageTypes[format]);
    };
    const previewName=photoVariantName("preview",format);
    const displayName=photoVariantName("display",format);
    if(error||!goodObject(previewName)||!goodObject(displayName)) return fail("Chưa tải đủ hai bản ảnh tối ưu.");
    if(originalPath){
      const {data:original,error:err}=await client.storage.from(ORIGINAL_BUCKET).list(folder,{limit:10});
      const size=Number(original?.find(x=>x.name===originalPath.split("/").pop())?.metadata?.size);
      if(err||!Number.isFinite(size)||size<1||size>MAX_ORIGINAL_BYTES)return fail("Chưa tìm thấy ảnh gốc.");
    }
    const {error:saveError}=await client.rpc("wedding_append_photo_v28",{
      p_id:id,p_url:bucket.getPublicUrl(folder+"/"+displayName).data.publicUrl,
      p_thumbnail:bucket.getPublicUrl(folder+"/"+previewName).data.publicUrl,
      p_width:width,p_height:height,p_folder:folder,p_original:originalPath,p_name:keepOriginal?name:null,
    });
    if(saveError) return fail("Không thể ghi vào album. Kiểm tra dung lượng và SQL V2.8.");
    refresh();return good("Đã thêm ảnh.");
  } catch {return fail("Ảnh đã tải lên nhưng chưa xác nhận được. Hãy thử lưu lại.");}
}

// Only delete paths generated by this feature; never remove external/Flickr files.
async function removeObjects(folder:string, original:string|null) {
  const client=db();
  // Old uploads use WebP, new uploads may use JPEG. Clean up both possible pairs.
  const variants=(["webp","jpg"] as const).flatMap(format=>
    (["preview","display"] as const).map(kind=>folder+"/"+photoVariantName(kind,format)));
  const requests=[client.storage.from(PHOTO_BUCKET).remove(variants)];
  if(original && original.startsWith(folder+"/original.") && extension(original))
    requests.push(client.storage.from(ORIGINAL_BUCKET).remove([original]));
  const results=await Promise.allSettled(requests);
  return results.every(r=>r.status==="fulfilled"&&!r.value.error);
}

export async function discardPhotoUpload(id: unknown, name: unknown): Promise<PhotoOperation> {
  const user=await admin();
  if(!user||!validId(id)||!validName(name))return fail("Yêu cầu không hợp lệ.");
  const folder=photoFolder(user.id,id);
  try {
    const {data,error}=await db().from("wedding_photos").select("id").eq("id",id).maybeSingle();
    if(error||data)return fail("Ảnh đã được đăng ký hoặc không thể xác minh.");
    return await removeObjects(folder,folder+"/original."+extension(name))?good("Đã hủy ảnh tải lên."):fail("Chưa dọn được file trong Storage.");
  }catch{return fail("Không thể dọn file trong Storage.");}
}

export async function photoChange(operation:unknown,id:unknown,caption?:unknown,position?:unknown):Promise<PhotoOperation>{
  if(!(await admin()))return fail("Vui lòng đăng nhập lại.");
  if(!validId(id))return fail("Ảnh không hợp lệ.");
  try {
    const client=db();
    if(operation==="edit"){
      if(typeof caption!=="string"||caption.length>500||typeof position!=="number"||!Number.isInteger(position)||position<0||position>1000000)
        return fail("Mô tả tối đa 500 ký tự; thứ tự từ 0 đến 1.000.000.");
      const {data,error}=await client.from("wedding_photos").update({caption:caption.trim(),position}).eq("id",id).select("id").maybeSingle();
      if(error||!data)return fail("Không thể lưu ảnh.");
      refresh();return good("Đã lưu ảnh.");
    }
    if(operation==="cover"){
      const {data,error}=await client.rpc("wedding_cover_photo_v28",{p_id:id});
      if(error||data!==true)return fail("Không thể chọn ảnh bìa.");
      refresh();return good("Đã đặt ảnh bìa cho cả hai thiệp.");
    }
    if(operation==="delete"){
      const {data,error}=await client.rpc("wedding_remove_photo_v28",{p_id:id});
      if(error||data?.status==="missing")return fail("Không tìm thấy ảnh hoặc không xóa được.");
      if(data?.status==="cover")return fail("Ảnh đang là ảnh bìa. Hãy chọn ảnh bìa khác trước khi xóa.");
      if(data?.status!=="removed")return fail("Không thể xóa ảnh.");
      refresh();
      if(validFolder(data.folder)){
        try{if(!await removeObjects(data.folder,typeof data.original==="string"?data.original:null))
          return good("Đã xóa khỏi album; chưa dọn hết file trong Storage.");}
        catch{return good("Đã xóa khỏi album; chưa dọn hết file trong Storage.");}
      }
      return good("Đã xóa ảnh.");
    }
    return fail("Thao tác không hợp lệ.");
  }catch{return fail("Không thể cập nhật album.");}
}

export async function addExternalPhoto(url:unknown,caption:unknown,position:unknown):Promise<PhotoOperation>{
  if(!(await admin()))return fail("Vui lòng đăng nhập lại.");
  if(!safeHttps(url)||typeof caption!=="string"||caption.length>500||typeof position!=="number"||!Number.isInteger(position)||position<0||position>1000000)
    return fail("URL, mô tả hoặc thứ tự không hợp lệ.");
  try {
    const client=db();
    const {count,error:countError}=await client.from("wedding_photos").select("id",{count:"exact",head:true});
    if(countError||count===null||count>=MAX_PHOTOS)return fail("Album đã đầy hoặc không thể kiểm tra album.");
    const {error}=await client.from("wedding_photos").insert({url,caption:caption.trim(),position});
    if(error)return fail("Không thể thêm ảnh.");
    refresh();return good("Đã thêm ảnh từ URL.");
  }catch{return fail("Không thể thêm ảnh.");}
}
