import {z} from 'zod';
import {applicationInput,type ApplicationInput} from '../domain/validation';
import {partnerChannelInput} from '../domain/publication';
export type PartnerFormState={status:'idle'|'success'|'error';code?:string;message?:string;fields?:Record<string,string>;values?:Record<string,string>;id?:string;version?:number;requestKey?:string};
export const channelLabels={JEWELI:'جوولی',TRAVEL_SHOP:'تجهیزات سفر',SOUVENIR_SHOP:'سوغات و صنایع دستی',TOURS:'تور و تجربه',STAYS:'اقامتگاه'} as const;
const common=['kind','businessName','contactName','contact','country','province','city','description','links','contactPreference','requestAssessment','agreementVersion'];
export const goodsFields=['title','sku','specifications','priceMinor','currency','declaredStock','preparationDays','shippingTerms','returnTerms'];
export const serviceFields=['title','location','serviceDescription','licenseInformation','inquiryContact','capacityInformation'];
const allowed=new Set([...common,...goodsFields,...serviceFields,'channels','id','version','requestKey','intent']);
export function preselectedChannel(input:unknown){const r=partnerChannelInput.safeParse(input);return r.success?r.data:null;}
export function formValues(data:FormData){const result:Record<string,string>={};for(const [key,value] of data)if(allowed.has(key)&&typeof value==='string'&&key!=='requestKey')result[key]=value.slice(0,8000);result.channels=data.getAll('channels').filter((v):v is string=>typeof v==='string').join('\n');return result;}
export function readApplicationForm(data:FormData):ApplicationInput{
 for(const [key,value] of data)if(!key.startsWith('$ACTION_')&&(!allowed.has(key)||typeof value!=='string'||(key!=='channels'&&data.getAll(key).length!==1)))throw new Error('INVALID_INPUT');
 const text=(key:string)=>String(data.get(key)??'');const base=Object.fromEntries(common.filter(k=>!['kind','links','requestAssessment'].includes(k)).map(k=>[k,text(k)]));
 const kind=text('kind');const typed=kind==='GOODS'?{goods:Object.fromEntries(goodsFields.map(k=>[k,['declaredStock','preparationDays'].includes(k)?(text(k)===''?NaN:Number(text(k))):text(k)]))}:{service:Object.fromEntries(serviceFields.map(k=>[k==='serviceDescription'?'description':k,text(k)]))};
 return applicationInput.parse({...base,kind,links:text('links').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),requestAssessment:['on','true'].includes(text('requestAssessment')),channels:data.getAll('channels'),...typed});
}
const errors:Record<string,string>={AUTH_REQUIRED:'برای ادامه وارد حساب شوید.',FORBIDDEN:'اجازهٔ این عملیات را ندارید.',NOT_FOUND:'درخواست در دسترس نیست.',ELI_APPROVAL_REQUIRED:'این تصمیم فقط در اختیار الی است.',ELI_APPROVER_NOT_CONFIGURED:'حساب تأییدکنندهٔ الی هنوز پیکربندی نشده است.',CONFLICT:'نسخه تغییر کرده است. متن شما حفظ شده؛ نسخهٔ تازه را در زبانهٔ دیگر بررسی و تغییرات را تطبیق دهید.',IDEMPOTENCY_CONFLICT:'این کلید قبلاً با اطلاعات دیگری استفاده شده؛ پس از بررسی وضعیت، تلاش تازه‌ای بسازید.',INVALID_TRANSITION:'این اقدام در وضعیت فعلی مجاز نیست.',PRIVATE_STORAGE_UNAVAILABLE:'ذخیره‌سازی و اسکن امن هنوز متصل نیست؛ فایل دریافت نشد.',COORDINATION_REQUIRED:'دستور مصوب هماهنگی یا نشانی نمونه هنوز ثبت نشده است.',PARTNER_UNAVAILABLE:'همکاری در حال حاضر در دسترس نیست.',UNAVAILABLE:'این مورد در دسترس نیست.',RATE_LIMITED:'درخواست‌ها بیش از حد مجاز است؛ کمی بعد تلاش کنید.',INVALID_INPUT:'فیلدهای مشخص‌شده را بررسی کنید.',INVALID_FILE:'فقط PDF یا تصویر مجاز تا سقف ۱۰ مگابایت پذیرفته می‌شود.',STALE_APPROVAL:'تأیید مربوط به نسخهٔ جاری نیست؛ بررسی تازه لازم است.'};
export function partnerFailure(error:unknown,data?:FormData):PartnerFormState{
 const fields:Record<string,string>={};const validation=error instanceof z.ZodError;if(validation)for(const issue of error.issues)fields[issue.path.join('.')]='این فیلد ناقص یا نامعتبر است.';
 const message=error instanceof Error?error.message:'';const code=validation?'INVALID_INPUT':Object.hasOwn(errors,message)?message:'UNAVAILABLE';
 return {status:'error',code,message:errors[code],fields,values:data?formValues(data):undefined};
}
