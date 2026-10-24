'use server';

import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {db} from '../../../../lib/db';
import {requireRole} from '../../../../lib/auth/guards';
import {OriginRegistryService} from '../../../../modules/products/infrastructure/geography';

type OriginFormState={status:'idle'|'saved'}|{status:'error';code:string;values:Record<string,string>};

export async function saveOrigin(_previous:OriginFormState,data:FormData):Promise<OriginFormState>{
 const values:Record<string,string>={};
 for(const key of ['kind','id','name','sourceReference','provinceId','expectedVersion']){
  const value=data.get(key);if(typeof value==='string')values[key]=value;
 }
 try{
  const user=await requireRole('Admin');
  const kind=z.enum(['province','city']).parse(values.kind);
  const expectedVersion=z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(2147483646)).parse(values.expectedVersion??'0');
  const input={id:values.id,name:values.name,sourceReference:values.sourceReference,expectedVersion};
  const service=new OriginRegistryService(db);
  if(kind==='city')await service.saveCity({id:user.id},{...input,provinceId:values.provinceId});
  else await service.saveProvince({id:user.id},input);
 }catch(error){
  const known=['AUTH_REQUIRED','FORBIDDEN','CONFLICT','ORIGIN_IDENTITY_CONFLICT','INVALID_ORIGIN'];
  return {status:'error',code:error instanceof z.ZodError?'VALIDATION':error instanceof Error&&known.includes(error.message)?error.message:'FAILED',values};
 }
 revalidatePath('/fa/admin/origins');
 return {status:'saved'};
}
