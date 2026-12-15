import {db,wedding} from '@/lib/db';
import {notFound} from 'next/navigation';
import Invitation from '../../invitation';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{token:string}>}){const {token}=await params;if(!/^(?:[a-f0-9]{48}|[A-Za-z0-9_-]{16})$/.test(token))notFound();const {data,error}=await db().from('wedding_guests').select('guest_name,token,status,attendees').eq('token',token).maybeSingle();if(error)throw new Error('Không thể tải thiệp');if(!data)notFound();const {settings,photos}=await wedding();return <Invitation settings={settings} photos={photos} guest={data}/>}
