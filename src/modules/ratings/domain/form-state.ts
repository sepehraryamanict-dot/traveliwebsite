import {ZodError} from 'zod';
import {parseRatingWrite} from './validation';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export type ReviewFormState={status:'idle'|'success'|'error';code?:'VALIDATION'|'CONFLICT'|'UNAVAILABLE'|'FORBIDDEN'|'RATE_LIMITED'|'UNKNOWN';submittedVersion?:number;values?:{score:string;body:string};ratingId?:string};
export function reviewFields(data:FormData){
 const values:Record<string,string>=Object.create(null);
 for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(!['score','body'].includes(key)||Object.hasOwn(values,key)||typeof value!=='string'||value.length>4000)throw new Error('VALIDATION');values[key]=value;}
 if(!/^[1-5]$/.test(values.score??''))throw new Error('VALIDATION');
 const {expectedVersion:_,...command}=parseRatingWrite({score:Number(values.score),expectedVersion:0,...(values.body===undefined?{}:{body:values.body.trim()||null})});void _;return command;
}
export function reviewFailure(error:unknown,data:FormData,submittedVersion:number):ReviewFormState{
 const message=error instanceof Error?error.message:'';
 const code=error instanceof ZodError||message==='VALIDATION'?'VALIDATION':message==='CONFLICT'?'CONFLICT':message==='FORBIDDEN'?'FORBIDDEN':message==='RATE_LIMITED'?'RATE_LIMITED':['NOT_FOUND','UNAVAILABLE','NOT_DELIVERED'].includes(message)?'UNAVAILABLE':'UNKNOWN';
 if(code==='UNKNOWN')logEvent('error','rating.action_failed',{requestId:correlationId(null)});
 return {status:'error',code,submittedVersion,values:{score:typeof data.get('score')==='string'?(data.get('score') as string).slice(0,2):'',body:typeof data.get('body')==='string'?(data.get('body') as string).slice(0,4000):''}};
}
