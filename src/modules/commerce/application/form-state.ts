import {z,ZodError} from 'zod';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export type CommerceFormState={status:'idle'|'success'|'error';version?:number;code?:'VALIDATION'|'CONFLICT'|'FORBIDDEN'|'UNAVAILABLE'|'STOCK'|'UNKNOWN';values?:{quantity:string;onHand:string;reason:string}};
const integer=z.string().regex(/^(0|[1-9]\d{0,9})$/).transform(Number);
export function readCommerceForm(data:FormData,kind:'quantity'|'stock'){
 const values:Record<string,unknown>=Object.create(null);const allowed=kind==='stock'?['onHand','reason']:['quantity'];for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(!allowed.includes(key)||Object.hasOwn(values,key))throw new ZodError([{code:'custom',path:[key],message:'Unknown or duplicate field'}]);values[key]=value;}
 return kind==='stock'?z.object({onHand:integer.refine(value=>value<=1000000000),reason:z.string().trim().min(1).max(1000)}).strict().parse(values):z.object({quantity:integer.refine(value=>value>=1&&value<=99)}).strict().parse(values);
}
export function commerceFormError(error:unknown,data:FormData,operation:string):CommerceFormState{
 const codes:Record<string,CommerceFormState['code']>={CONFLICT:'CONFLICT',FORBIDDEN:'FORBIDDEN',AUTH_REQUIRED:'FORBIDDEN',NOT_FOUND:'UNAVAILABLE',NOT_SELLABLE:'UNAVAILABLE',INSUFFICIENT_STOCK:'STOCK',ALLOCATED_STOCK:'STOCK',INVALID_MONEY:'VALIDATION'};const code=error instanceof ZodError?'VALIDATION':error instanceof Error?codes[error.message]??'UNKNOWN':'UNKNOWN';
 if(code==='UNKNOWN')logEvent('error','commerce.action_failed',{operation:['add','change','remove','stock'].includes(operation)?operation:'unknown',requestId:correlationId(null)});
 const text=(key:string)=>typeof data.get(key)==='string'?data.get(key) as string:'';return {status:'error',code,values:{quantity:text('quantity'),onHand:text('onHand'),reason:text('reason')}};
}
