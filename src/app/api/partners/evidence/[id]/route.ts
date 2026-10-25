import {requireUser} from '../../../../../lib/auth/guards';
import {apiError} from '../../../../../lib/http';
import {partnerEvidence} from '../../../../../modules/partners/infrastructure/runtime';
import {evidenceResponse} from '../../../../../modules/partners/infrastructure/attachments';
export const runtime='nodejs';export const dynamic='force-dynamic';
export function HEAD(){return new Response(null,{status:405,headers:{allow:'GET','cache-control':'private, no-store'}});}
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const site=request.headers.get('sec-fetch-site');if(site&&!['same-origin','none'].includes(site))throw new Error('FORBIDDEN');
  const user=await requireUser();return await evidenceResponse(partnerEvidence(),{userId:user.id},(await params).id);
 }catch(error){
  const code=error instanceof Error?error.message:'';
  if(['NOT_FOUND','UNAVAILABLE','PRIVATE_STORAGE_UNAVAILABLE','EVIDENCE_INTEGRITY_FAILED'].includes(code))return Response.json({error:code==='PRIVATE_STORAGE_UNAVAILABLE'?'UNAVAILABLE':'NOT_FOUND'},{status:code==='PRIVATE_STORAGE_UNAVAILABLE'?503:404,headers:{'cache-control':'private, no-store'}});
  return apiError(error);
 }
}
