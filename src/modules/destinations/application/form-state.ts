import {parseDestination} from '../domain/destination';
export type DestinationFormState={status:'idle'|'saved'|'error';code?:string;values?:Record<string,string>;message?:string};
export const destinationTextFields={title:'عنوان',slug:'شناسه نشانی لاتین',introduction:'معرفی',body:'متن کامل',sourceDescription:'منبع عمومی',checkedDate:'تاریخ بررسی میلادی',sourceEvidence:'شواهد خصوصی',accessNotes:'دسترسی',safetyNotes:'نکات ایمنی',photographyNotes:'نکات عکاسی',popularityEvidence:'شاهد پربازدید بودن ـ خصوصی'};
export function readDestinationForm(data:FormData){
 const scalar=(key:string)=>{const v=data.getAll(key);if(v.length>1||v.some(x=>typeof x!=='string'))throw new Error('INVALID_INPUT');return String(v[0]??'').trim();};
 const fields:Record<string,unknown>={};for(const key of Object.keys(destinationTextFields)){const v=scalar(key);if(v)fields[key]=v;}
 for(const key of ['kind','primaryPlaceId','locationMode'])fields[key]=scalar(key);
 for(const key of ['exact','approximate']){const lat=scalar(key+'Latitude'),lng=scalar(key+'Longitude');if(lat||lng){if(!lat||!lng)throw new Error('INVALID_INPUT');fields[key+'Point']={latitude:Number(lat),longitude:Number(lng)};}}
 fields.nearbyCityIds=JSON.parse(scalar('nearbyCityIds')||'[]');fields.categories=data.getAll('categories');fields.media=JSON.parse(scalar('media')||'[]');
 fields.bestMonths=(scalar('bestMonths')||'').split(',').filter(Boolean).map(Number);
 for(const key of ['shortTrip','editorPick','popular'])fields[key]=scalar(key)==='on';
 const order=scalar('featuredOrder');if(order)fields.featuredOrder=Number(order);
 return parseDestination(fields);
}
export function destinationFormError(error:unknown,data:FormData):DestinationFormState{
 const m=error instanceof Error?error.message:'';const code=['CONFLICT','FORBIDDEN','AUTH_REQUIRED','DUPLICATE_DESTINATION','INVALID_TRANSITION','INCOMPLETE_PUBLICATION','INVALID_GEOGRAPHY','IDENTITY_CONFLICT'].includes(m)?m:'INVALID_INPUT';
 const values=Object.fromEntries([...data].filter((entry):entry is [string,string]=>typeof entry[1]==='string').map(([k,v])=>[k,v.slice(0,80000)]));values.categories=JSON.stringify(data.getAll('categories').filter(v=>typeof v==='string'));
 return {status:'error',code,message:code==='CONFLICT'?'نسخه جدیدتری ذخیره شده؛ متن شما حفظ شده است.':'ذخیره انجام نشد؛ اطلاعات و مجوز دسترسی را بررسی کنید.',values};
}
