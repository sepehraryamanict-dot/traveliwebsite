import {requireUser} from '../../../../../../lib/auth/guards';
import {apiError,requireSameOrigin} from '../../../../../../lib/http';
import {photoDownloads} from '../../../../../../modules/commerce/infrastructure/photo-runtime';
export const runtime='nodejs';export const dynamic='force-dynamic';
// Explicitly avoid Next's automatic HEAD→GET fallback consuming first delivery.
export function HEAD(){return new Response(null,{status:405,headers:{allow:'GET','cache-control':'private, no-store'}});}
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 try{
  if(request.headers.has('next-router-prefetch')||['purpose','sec-purpose'].some(header=>/prefetch|prerender/i.test(request.headers.get(header)??'')))throw new Error('FORBIDDEN');
  const site=request.headers.get('sec-fetch-site');if(site&&!['same-origin','none'].includes(site))throw new Error('FORBIDDEN');if(!site||request.headers.has('origin'))requireSameOrigin(request);
  const actor=await requireUser();const file=await photoDownloads().read(actor.id,(await params).id);
  return new Response(typeof file.body==='string'?file.body:new Uint8Array(file.body),{headers:{'content-type':file.mimeType,'content-disposition':`attachment; filename="${file.filename}"`,'cache-control':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}});
 }catch(error){const code=error instanceof Error?error.message:'';if(code==='NOT_FOUND')return Response.json({error:'NOT_FOUND'},{status:404,headers:{'cache-control':'private, no-store'}});if(code==='ORIGINAL_STORAGE_UNAVAILABLE')return Response.json({error:'UNAVAILABLE'},{status:503,headers:{'cache-control':'private, no-store'}});return apiError(error);}
}
