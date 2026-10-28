import {z} from 'zod';
import {readCityForm} from '../../destinations/application/city-form';
import {parseTourDraft} from '../domain/validation';
const keys=['title','body','slug','category','destination','organizer','contact','conditions','itinerary','experienceIds','schedules','destinationPlaceIds'] as const;
export type TourFormState={status:'idle'|'saved'|'error';message?:string;values?:Record<string,string>};
export function parseTourForm(data:FormData){
 for(const k of keys)if(data.getAll(k).length>1)throw new Error('INVALID_FORM');
 const get=(k:string)=>{const v=data.get(k);if(v!==null&&typeof v!=='string')throw new Error('INVALID_FORM');return v||undefined;};
 const parse=(k:string)=>{const v=get(k)??'[]';if(v.length>60000)throw new Error('INVALID_FORM');return JSON.parse(v);};
 const optional=Object.fromEntries(['category','destination','organizer','contact','conditions','itinerary'].flatMap(k=>get(k)?.trim()?[[k,get(k)!.trim()]]:[]));
 return {title:z.string().trim().min(1).max(180).refine(v=>!v.includes('\u0000')).parse(get('title')),body:z.string().trim().min(1).max(50000).refine(v=>!v.includes('\u0000')).parse(get('body')),tourDraft:parseTourDraft({destinationPlaceIds:readCityForm(data),schemaVersion:1,...optional,experienceIds:parse('experienceIds'),schedules:parse('schedules')})};
}
export function tourFormError(error:unknown,data:FormData):TourFormState{
 const values=Object.fromEntries(keys.map(k=>[k,typeof data.get(k)==='string'?String(data.get(k)).slice(0,60000):'']));
 const code=error instanceof Error?error.message:'';
 return {status:'error',values,message:code==='CONFLICT'?'نسخه تغییر کرده است؛ صفحه را تازه کنید و تغییرات را دوباره بررسی کنید.':code==='FORBIDDEN'||code==='AUTH_REQUIRED'?'دسترسی مدیریت لازم است.':code==='INVALID_TOUR_EXPERIENCE'?'تجربه انتخاب‌شده یا سفر والد آن منتشر نیست.':error instanceof z.ZodError||error instanceof SyntaxError||code==='INVALID_FORM'?'اطلاعات را بررسی کنید؛ تاریخ‌ها باید با منطقه زمانی و پایان پس از شروع باشند.':'ذخیره انجام نشد؛ اطلاعات را بررسی کنید و دوباره تلاش کنید.'};
}
