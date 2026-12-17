"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Photo } from "@/lib/types";
import { MAX_ORIGINAL_BYTES, MAX_PHOTOS, extension, imageTypes, previewUrl, type PhotoOperation, type PhotoDisplayFormat } from "@/lib/photo-media";
import { preparePhotoUpload, finishPhotoUpload, discardPhotoUpload, photoChange, addExternalPhoto } from "./actions";
import { prepareImage } from "./prepare-image";
import styles from "./photo-manager.module.css";

type Pending = { id: string; name: string; width: number; height: number; keep: boolean; format: PhotoDisplayFormat; complete: boolean };

function PhotoCard({photo,coverUrl,busy,onChange}:{photo:Photo;coverUrl:string;busy:boolean;onChange:(operation:"edit"|"cover"|"delete",photo:Photo,caption?:string,position?:number)=>void}) {
  const isCover = photo.url===coverUrl || photo.thumbnail_url===coverUrl;
  return <article className={styles.card}>
    <div className={styles.picture}>
      <img src={previewUrl(photo)} alt={photo.caption||"Ảnh cưới"} loading="lazy" decoding="async" />
      {isCover&&<span className={styles.coverTag}>Ảnh bìa</span>}
    </div>
    <form className="form" onSubmit={e=>{
      e.preventDefault();
      const f=new FormData(e.currentTarget);
      onChange("edit",photo,String(f.get("caption")||""),Number(f.get("position")));
    }}>
      <label>Mô tả<input name="caption" maxLength={500} defaultValue={photo.caption} disabled={busy}/></label>
      <label>Thứ tự<input name="position" type="number" min={0} max={1000000} required defaultValue={photo.position} disabled={busy}/></label>
      <button className="outline" disabled={busy}>Lưu</button>
    </form>
    <p className={styles.meta}>{photo.thumbnail_url ? "Supabase · Ảnh tối ưu" : "Ảnh từ URL"}{photo.has_original?" · Có ảnh gốc":""}</p>
    <div className={styles.actions}>
      <button type="button" className="outline" disabled={busy||isCover} onClick={()=>onChange("cover",photo)}>{isCover?"Đã làm ảnh bìa":"Đặt làm ảnh bìa"}</button>
      {photo.has_original&&<a className="outline link" href={"/api/photo-original/"+photo.id}>Tải ảnh gốc</a>}
      <button type="button" className="outline" disabled={busy||isCover} onClick={()=>onChange("delete",photo)}>Xóa ảnh</button>
    </div>
  </article>;
}

export default function PhotoManager({photos,coverUrl}:{photos:Photo[];coverUrl:string}){
  const router=useRouter();
  const [keep,setKeep]=useState(true);
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState("");
  const [notice,setNotice]=useState<PhotoOperation|null>(null);
  const [pending,setPending]=useState<Pending[]>([]);
  const running=useRef(false);
  const input=useRef<HTMLInputElement>(null);
  function begin(){
    if(running.current)return false;
    running.current=true;setBusy(true);setNotice(null);return true;
  }
  function end(){running.current=false;setBusy(false);setProgress("");}
  function clear(id:string){setPending(p=>p.filter(x=>x.id!==id));}

  async function upload(files:File[]){
    if(!files.length||!begin())return;
    const failures:string[]=[];
    let done=0;
    try{
      const storage=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
        auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      }).storage;
      for(let i=0;i<files.length;i++){
        const file=files[i],ext=extension(file.name);
        if(photos.length+done>=MAX_PHOTOS){failures.push("Album đã đủ 300 ảnh.");break;}
        if(!ext||file.size<=0||file.size>MAX_ORIGINAL_BYTES){failures.push(file.name+": chỉ nhận JPG, PNG, WebP tối đa 30 MB.");continue;}
        let waiting:Pending|undefined;
        try{
          setProgress(`Đang tối ưu ảnh ${i+1}/${files.length}: ${file.name}`);
          const variants=await prepareImage(file);
          const ticket=await preparePhotoUpload(file.name,file.size,keep,variants.format);
          if(!ticket.ok){failures.push(file.name+": "+ticket.message);continue;}
          const id=ticket.ticket.id;
          waiting={id,name:file.name,width:variants.width,height:variants.height,keep,format:variants.format,complete:false};
          setPending(p=>[...p,waiting!]);
          setProgress(`Đang tải ảnh ${i+1}/${files.length}: ${file.name}`);
          const results=await Promise.allSettled(ticket.ticket.items.map(item=>{
            const data=item.kind==="preview"?variants.preview:item.kind==="display"?variants.display:new Blob([file],{type:imageTypes[ext]});
            return storage.from(item.bucket).uploadToSignedUrl(item.path,item.token,data,{
              contentType:data.type,cacheControl:item.kind==="original"?"0":"86400",
            });
          }));
          if(results.some(r=>r.status!=="fulfilled"||r.value.error)){
            const discard=await discardPhotoUpload(id,file.name);
            if(discard.ok)clear(id);
            failures.push(file.name+": upload không thành công. "+(variants.format==="jpg"?"Kiểm tra đã chạy SQL V2.9 cho bucket ảnh. ":"")+(discard.ok?"Hãy chọn lại ảnh.":discard.message));
            continue;
          }
          setPending(p=>p.map(x=>x.id===id?{...x,complete:true}:x));
          const result=await finishPhotoUpload(id,file.name,variants.width,variants.height,keep,variants.format);
          if(result.ok){done++;clear(id);}else failures.push(file.name+": "+result.message);
        }catch(e){failures.push(file.name+": "+(e instanceof Error?e.message:"Lỗi kết nối."));}
      }
      setNotice({ok:!failures.length,message:[`Đã thêm ${done}/${files.length} ảnh.`,...failures].join("\n")});
      router.refresh();
    }catch{setNotice({ok:false,message:"Không thể kết nối Storage."});}
    finally{end();}
  }

  async function recover(file:Pending,discard:boolean){
    if(!begin())return;
    try{
      const result=discard?await discardPhotoUpload(file.id,file.name):await finishPhotoUpload(file.id,file.name,file.width,file.height,file.keep,file.format);
      setNotice(result);if(result.ok)clear(file.id);router.refresh();
    }catch{setNotice({ok:false,message:"Không thể hoàn thành thao tác."});}
    finally{end();}
  }
  async function change(operation:"edit"|"cover"|"delete",photo:Photo,caption?:string,position?:number){
    if(operation==="delete"&&!window.confirm(photo.has_original?"Xóa ảnh khỏi cả hai thiệp, trình chiếu và xóa cả bản gốc lưu trên Supabase?":"Xóa ảnh khỏi album chung và trình chiếu?"))return;
    if(!begin())return;
    try{setNotice(await photoChange(operation,photo.id,caption,position));router.refresh();}
    catch{setNotice({ok:false,message:"Không thể cập nhật album."});}
    finally{end();}
  }
  return <section className="admin-panel">
    <div className={styles.heading}><div><h2>Album ảnh cưới</h2><p className="small">Dùng chung cho cả hai thiệp và trình chiếu.</p></div><span className={styles.meta}>{photos.length}/{MAX_PHOTOS} ảnh</span></div>
    <div className={styles.upload}>
      <div><strong>Tải ảnh từ thiết bị</strong><p className="small">JPG, PNG, WebP · Tối đa 30 MB/ảnh · Tự tối ưu WebP hoặc JPEG, hỗ trợ điện thoại.</p>
      <label className={styles.check}><input type="checkbox" checked={keep} disabled={busy} onChange={e=>setKeep(e.target.checked)}/> Giữ ảnh gốc riêng trong Supabase</label>
      <p className="small">{keep?"Admin có thể tải lại ảnh nguyên bản; khách chỉ xem ảnh tối ưu.":"Chỉ lưu ảnh tối ưu; hãy giữ ảnh gốc trên thiết bị hoặc Flickr."}</p></div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden onChange={e=>{
        const files=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";void upload(files);
      }}/>
      <button type="button" className="primary" disabled={busy||photos.length>=MAX_PHOTOS} onClick={()=>input.current?.click()}>+ Tải ảnh lên</button>
    </div>
    {progress&&<div className={styles.progress} role="status"><progress aria-label="Đang xử lý ảnh"/><span>{progress}</span></div>}
    {notice&&<p role={notice.ok?"status":"alert"} className={notice.ok?styles.success:styles.error}>{notice.message}</p>}
    {pending.map(file=><div key={file.id} className={styles.pending}><span>{file.name} — chưa xác nhận album.</span><div className={styles.actions}>
      {file.complete&&<button className="outline" disabled={busy} onClick={()=>void recover(file,false)}>Thử lưu lại</button>}
      <button className="outline" disabled={busy} onClick={()=>{if(window.confirm("Hủy và dọn file chưa đăng ký?"))void recover(file,true);}}>Hủy upload</button>
    </div></div>)}
    <details className={styles.external}><summary>Thêm ảnh từ Flickr / URL (tùy chọn)</summary>
      <form className="form fields" onSubmit={async e=>{
        e.preventDefault();
        const form=e.currentTarget,f=new FormData(form);
        if(!begin())return;
        try{
          const result=await addExternalPhoto(String(f.get("url")||""),String(f.get("caption")||""),Number(f.get("position")));
          setNotice(result);if(result.ok)form.reset();router.refresh();
        }catch{setNotice({ok:false,message:"Không thể thêm ảnh."});}finally{end();}
      }}>
        <label>URL ảnh trực tiếp<input type="url" name="url" required placeholder="https://live.staticflickr.com/...jpg" disabled={busy}/></label>
        <label>Mô tả<input name="caption" maxLength={500} disabled={busy}/></label>
        <label>Thứ tự<input name="position" type="number" min={0} max={1000000} defaultValue={photos.length?Math.max(...photos.map(p=>p.position))+1:0} disabled={busy}/></label>
        <button className="outline" disabled={busy||photos.length>=MAX_PHOTOS}>Thêm ảnh</button>
      </form>
    </details>
    <div className={styles.grid}>{photos.map(p=><PhotoCard key={p.id+":"+p.caption+":"+p.position} photo={p} coverUrl={coverUrl} busy={busy} onChange={(op,photo,caption,pos)=>void change(op,photo,caption,pos)}/>)}</div>
    {!photos.length&&<p className="small">Chưa có ảnh trong album.</p>}
  </section>;
}
