'use server';
import {z} from 'zod';
import {revalidatePath} from 'next/cache';
import {requireUser} from '../../../../lib/auth/guards';
import {editorialRepository} from '../../../../modules/ratings/editorial-runtime';
import type {EditorialCommand,EditorialFormState} from '../../../../modules/ratings/domain/editorial-form-state';
import {editorialId} from '../../../../modules/ratings/domain/editorial';
const commandInput=z.object({operation:z.enum(['save-profile','publish-profile','save-record','publish-record','archive-record']),id:editorialId.nullable(),version:z.number().int().min(0).max(2147483646),productId:editorialId.optional(),kind:z.enum(['EVALUATION','MEDIA','CLAIM']).optional()}).strict();
export async function editorialAction(command:EditorialCommand,_previous:EditorialFormState,data:FormData):Promise<EditorialFormState>{
 try{
  const user=await requireUser(),c=commandInput.parse(command),saving=c.operation.startsWith('save-');
  const fields=[...data.keys()].filter(key=>!key.startsWith('$ACTION_'));
  if(fields.some(k=>k!=='definition')||data.getAll('definition').length>1||(!saving&&fields.length))throw new Error('VALIDATION');
  let input:unknown;
  if(saving){const raw=z.string().max(60000).parse(data.get('definition'));try{input=JSON.parse(raw);}catch{throw new Error('VALIDATION');}}
  let row;
  if(c.operation==='save-profile')row=await editorialRepository.saveProfile(user.id,c.id,c.version,input);
  else if(c.operation==='save-record')row=await editorialRepository.saveRecord(user.id,c.id,c.version,{productId:editorialId.parse(c.productId),kind:z.enum(['EVALUATION','MEDIA','CLAIM']).parse(c.kind),definition:input});
  else {const id=editorialId.parse(c.id);row=c.operation==='publish-profile'?await editorialRepository.publishProfile(user.id,id,c.version):c.operation==='publish-record'?await editorialRepository.publishRecord(user.id,id,c.version):await editorialRepository.archiveRecord(user.id,id,c.version);}
  revalidatePath('/fa','layout');return {status:'success',id:row.id,version:row.version};
 }catch(error){const allowed=['AUTH_REQUIRED','FORBIDDEN','ELI_APPROVAL_REQUIRED','CONFLICT','NOT_FOUND','UNAVAILABLE','INVALID_CATEGORY','INVALID_PROFILE','INVALID_EVALUATION','IMMUTABLE_TARGET','INCOMPLETE_EVALUATION','INVALID_CLAIM_DATE','FUTURE_DATE','CRITICAL_GATE','VALIDATION'];
  return {status:'error',code:error instanceof z.ZodError?'VALIDATION':error instanceof Error&&allowed.includes(error.message)?error.message:'UNAVAILABLE'};
 }
}
