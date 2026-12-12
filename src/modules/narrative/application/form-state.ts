import {z,ZodError} from 'zod';
import {readCityForm} from '../../destinations/application/city-form';
import {narrativeInput} from '../domain/validation';
import type {NarrativeKind} from '../domain/types';
export type NarrativeErrorCode='VALIDATION'|'CONFLICT'|'DUPLICATE'|'FORBIDDEN'|'REFERENCE'|'DEPENDENCY'|'UNKNOWN';
export type NarrativeFormValues={editorial?:string;destinationPlaceIds?:string;kind:string;slug:string;title:string;body:string;coverMediaId:string;journeyIds:string[];links:string[]};
export type NarrativeFormState={status:'idle'|'error';code?:NarrativeErrorCode;values?:NarrativeFormValues;fields?:Record<string,string[]|undefined>};
function text(data:FormData,key:string){const value=data.get(key);return typeof value==='string'?value:'';}
export function narrativeFormValues(data:FormData):NarrativeFormValues{return {editorial:text(data,'editorial'),destinationPlaceIds:text(data,'destinationPlaceIds'),kind:text(data,'kind'),slug:text(data,'slug'),title:text(data,'title'),body:text(data,'body'),coverMediaId:text(data,'coverMediaId'),journeyIds:data.getAll('journeyIds').filter((v):v is string=>typeof v==='string'),links:data.getAll('links').filter((v):v is string=>typeof v==='string')};}
export function readNarrativeForm(data:FormData,fixedKind?:NarrativeKind){
 const media=data.get('coverMediaId');const raw=data.get('editorial');let editorial:unknown;
 if(raw!==null&&raw!==''){try{if(typeof raw!=='string'||raw.length>300000)throw new Error();editorial=JSON.parse(raw);}catch{throw new ZodError([{code:'custom',path:['editorial'],message:'INVALID_EDITORIAL'}]);}}
 return narrativeInput.parse({editorial,destinationPlaceIds:readCityForm(data),kind:fixedKind??data.get('kind'),locale:'fa',slug:data.get('slug'),title:data.get('title'),body:data.get('body'),coverMediaId:media===null||media===''?undefined:media,journeyIds:data.getAll('journeyIds'),links:data.getAll('links').map(value=>{if(typeof value!=='string')return value;const split=value.indexOf(':');if(split<1)return value;return {kind:value.slice(0,split),id:value.slice(split+1)};})});
}
export function narrativeFormError(error:unknown,data:FormData):NarrativeFormState{
 const message=error instanceof Error?error.message:'';const codes:Record<string,NarrativeErrorCode>={CONFLICT:'CONFLICT',DUPLICATE_NARRATIVE:'DUPLICATE',AUTH_REQUIRED:'FORBIDDEN',FORBIDDEN:'FORBIDDEN',INVALID_PARENT:'REFERENCE',INVALID_LINK:'REFERENCE',UNPUBLISHED_LINK:'REFERENCE',INVALID_MEDIA:'REFERENCE',UNPUBLISHED_PARENT:'DEPENDENCY',INVALID_TRANSITION:'CONFLICT'};
 return {status:'error',code:error instanceof ZodError?'VALIDATION':codes[message]??'UNKNOWN',values:narrativeFormValues(data),...(error instanceof ZodError?{fields:z.flattenError(error).fieldErrors}:{})};
}
