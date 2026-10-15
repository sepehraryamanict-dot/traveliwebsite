import {ZodError} from 'zod';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export type OperationFormState={status:'idle'|'success'|'error';submittedVersion?:number|null;code?:'VALIDATION'|'CONFLICT'|'FORBIDDEN'|'UNAVAILABLE'|'UNKNOWN';values?:Record<string,string>};
export function operationFields(data:FormData,keys:readonly string[]){
 const values:Record<string,string>=Object.create(null);
 for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(!keys.includes(key)||Object.hasOwn(values,key)||typeof value!=='string'||value.length>500)throw new Error('VALIDATION');if(value.trim())values[key]=value;}
 return values;
}
export function operationFailure(error:unknown,data:FormData):OperationFormState{
 const message=error instanceof Error?error.message:'';
 const code=error instanceof ZodError||message==='VALIDATION'?'VALIDATION':message==='CONFLICT'?'CONFLICT':message==='FORBIDDEN'?'FORBIDDEN':['NOT_FOUND','REFUND_INELIGIBLE','REFUND_BLOCKS_FULFILLMENT','INVALID_TRANSITION','LOCAL_REFUND_DISABLED'].includes(message)?'UNAVAILABLE':'UNKNOWN';
 if(code==='UNKNOWN')logEvent('error','physical_operations.action_failed',{requestId:correlationId(null)});
 return {status:'error',code,values:Object.fromEntries(['reason','carrier','tracking','evidence'].map(key=>[key,typeof data.get(key)==='string'?(data.get(key) as string).slice(0,500):'']))};
}
