import {ZodError} from 'zod';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export type PhotoFormState={status:'idle'|'success'|'error';code?:'VALIDATION'|'CONFLICT'|'FORBIDDEN'|'UNAVAILABLE'|'PENDING_ORDER_EXISTS'|'UNKNOWN';values?:Record<string,string>;submittedVersion?:number|null;submittedDigest?:string};
export const photoDefinitionFields=['title','description','licenseName','licenseVersion','terms','priceMinor'] as const;
export function photoFields(data:FormData,allowed:readonly string[]){
 const values:Record<string,string>=Object.create(null);
 for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(!allowed.includes(key)||Object.hasOwn(values,key)||typeof value!=='string'||value.length>(key==='terms'?5000:key==='description'?3000:500))throw new Error('VALIDATION');values[key]=value;}
 return values;
}
export function photoFailure(error:unknown,data:FormData):PhotoFormState{
 const message=error instanceof Error?error.message:'';
 const code=error instanceof ZodError||message==='VALIDATION'?'VALIDATION':message==='CONFLICT'?'CONFLICT':message==='FORBIDDEN'?'FORBIDDEN':message==='PENDING_ORDER_EXISTS'?'PENDING_ORDER_EXISTS':['NOT_FOUND','NOT_SELLABLE','DUPLICATE_PHOTO','INVALID_MEDIA','REFUND_UNAVAILABLE','INVALID_TRANSITION','LOCAL_PAYMENT_DISABLED','LOCAL_REFUND_DISABLED','ORIGINAL_STORAGE_UNAVAILABLE'].includes(message)?'UNAVAILABLE':'UNKNOWN';
 if(code==='UNKNOWN')logEvent('error','photo.action_failed',{requestId:correlationId(null)});
 const values:Record<string,string>={};for(const key of [...photoDefinitionFields,'galleryItemId','originalKey','reason']){const value=data.get(key);if(typeof value==='string')values[key]=value.slice(0,key==='terms'?5000:key==='description'?3000:500);}
 return {status:'error',code,values};
}
