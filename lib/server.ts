import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {defaults,Settings} from './types';
export function db(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)throw new Error('Chưa cấu hình Supabase');return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})}
export async function settings():Promise<Settings>{const {data,error}=await db().from('wedding_settings').select('data').eq('id',1).single();if(error)throw error;return {...defaults,...data.data};}
export async function authorized(req:Request){const token=req.headers.get('authorization')?.replace(/^Bearer /i,'');if(!token)return false;const {data,error}=await db().auth.getUser(token);const emails=(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);return !error&&!!data.user?.email&&emails.includes(data.user.email.toLowerCase());}
