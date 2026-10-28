import {requireRole} from '../../../../../lib/auth/guards';
import {db} from '../../../../../lib/db';
import {GeographyService} from '../../../../../modules/destinations/infrastructure/geography';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const user=await requireRole('Admin');const q=new URL(request.url).searchParams.get('q')??'';return Response.json(await new GeographyService(db).listCityOptions({id:user.id},{q}),{headers:{'Cache-Control':'private, no-store'}});}catch(e){const m=e instanceof Error?e.message:'';return Response.json({error:'امکان دریافت شهرها نیست'},{status:m==='AUTH_REQUIRED'?401:m==='FORBIDDEN'?403:400,headers:{'Cache-Control':'private, no-store'}});}}
