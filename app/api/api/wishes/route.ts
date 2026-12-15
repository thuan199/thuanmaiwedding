// Legacy URL uses the same validated and rate-limited implementation.
import { GET as getWishes, POST as postWish } from '../../wishes/route';
export const dynamic = 'force-dynamic';
export const GET = getWishes;
export const POST = postWish;
