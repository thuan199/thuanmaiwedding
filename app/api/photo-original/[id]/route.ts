import { admin, db } from "@/lib/db";
import { ORIGINAL_BUCKET, photoUuid } from "@/lib/photo-media";

export const dynamic = "force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  if(!await admin())return new Response("Vui lòng đăng nhập.",{status:401});
  const {id}=await params;
  if(!photoUuid.test(id))return new Response("Không tìm thấy ảnh.",{status:404});
  const client=db();
  const {data,error}=await client.from("wedding_photos").select("original_path,original_name").eq("id",id).maybeSingle();
  if(error||!data?.original_path)return new Response("Không tìm thấy ảnh gốc.",{status:404});
  const {data:signed,error:signError}=await client.storage.from(ORIGINAL_BUCKET).createSignedUrl(data.original_path,60,{download:data.original_name||true});
  if(signError||!signed)return new Response("Không thể tải ảnh gốc.",{status:503});
  return new Response(null,{status:302,headers:{Location:signed.signedUrl,"Cache-Control":"private, no-store"}});
}
