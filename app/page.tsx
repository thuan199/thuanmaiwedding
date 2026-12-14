import {wedding} from '@/lib/db';
import Invitation from './invitation';
export const dynamic='force-dynamic';
export default async function Page(){const {settings,photos}=await wedding();return <Invitation settings={settings} photos={photos}/>}
