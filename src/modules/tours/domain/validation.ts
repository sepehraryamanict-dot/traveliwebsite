import {z} from 'zod';
import {cityPlaceIds} from '../../destinations/domain/validation';
import {categorySlugs,tourSections,type TourDefinition,type TourQuery,type TourCategory} from './types';
const text=(max:number)=>z.string().trim().min(1).max(max).refine(x=>!x.includes('\u0000'),'متن نامعتبر');
const instant=z.iso.datetime({offset:true}).refine(x=>Number.isFinite(Date.parse(x)));
const schedule=z.object({id:text(120),startsAt:instant,endsAt:instant,timeZone:text(100).refine(x=>{try{new Intl.DateTimeFormat('en',{timeZone:x});return true;}catch{return false;}},'منطقه زمانی نامعتبر'),status:z.enum(['SCHEDULED','CANCELLED'])}).strict().refine(x=>Date.parse(x.endsAt)>Date.parse(x.startsAt),'پایان باید پس از شروع باشد');
export const tourDraftSchema=z.object({destinationPlaceIds:cityPlaceIds,schemaVersion:z.literal(1),category:z.enum(['NATURE','DOMESTIC','INTERNATIONAL','FESTIVAL_EVENT']).optional(),destination:text(180).optional(),organizer:text(180).optional(),contact:text(1000).optional(),conditions:text(5000).optional(),itinerary:text(20000).optional(),experienceIds:z.array(text(120)).max(40).refine(x=>new Set(x).size===x.length),schedules:z.array(schedule).max(52)}).strict().superRefine((x,c)=>{
 if(new Set(x.schedules.map(s=>s.id)).size!==x.schedules.length||new Set(x.schedules.map(s=>Date.parse(s.startsAt)+':'+Date.parse(s.endsAt))).size!==x.schedules.length)c.addIssue({code:'custom',path:['schedules'],message:'شناسه و بازه برنامه‌ها نباید تکراری باشند'});
});
export function parseTourDraft(input:unknown):TourDefinition{return tourDraftSchema.parse(input);}
export const tourPublicationSchema=tourDraftSchema.refine(x=>!!x.category&&x.experienceIds.length>0,'دسته و تجربه منتشرشده الزامی است');
export function parseTourPublication(input:unknown):TourDefinition{return tourPublicationSchema.parse(input);}
export function parseTourQuery(input:Record<string,string|string[]|undefined>):TourQuery{
 const base:TourQuery={invalid:false,upcomingPage:1,activePage:1,completedPage:1,undatedPage:1,cancelledPage:1};
 for(const key of ['q','category',...tourSections.map(s=>s+'Page')])if(Array.isArray(input[key]))return {...base,invalid:true};
 const q=input.q as string|undefined,category=input.category as string|undefined;
 if(q?.trim()){const v=text(200).safeParse(q);if(!v.success)return {...base,invalid:true};base.q=v.data;}
 if(category){const match=(Object.keys(categorySlugs) as TourCategory[]).find(k=>categorySlugs[k]===category);if(!match)return {...base,invalid:true};base.category=match;}
 for(const s of tourSections){const key=`${s}Page` as const,v=input[key];if(v!==undefined){if(typeof v!=='string'||!/^\d+$/.test(v)||Number(v)<1||Number(v)>10000)return {...base,invalid:true};base[key]=Number(v);}}
 return base;
}
