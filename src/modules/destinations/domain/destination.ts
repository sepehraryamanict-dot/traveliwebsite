import {z} from 'zod';
import {boundedText,placeId,cityPlaceIds} from './validation';
import type {ReleasedLocation} from './types';
const coordinate=z.object({latitude:z.number().finite().min(-90).max(90),longitude:z.number().finite().min(-180).max(180)}).strict();
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===s&&s<=new Date().toISOString().slice(0,10);});
export const destinationSchema=z.object({
 title:boundedText(180),slug:placeId,kind:z.enum(['CITY','ATTRACTION']),primaryPlaceId:placeId,nearbyCityIds:cityPlaceIds.default([]),
 introduction:boundedText(20000).optional(),body:boundedText(80000).optional(),sourceDescription:boundedText(2000).optional(),checkedDate:date.optional(),sourceEvidence:boundedText(8000).optional(),
 categories:z.array(z.enum(['PRISTINE','HISTORICAL','NATURAL','PHOTOGRAPHY'])).max(4).default([]).transform(v=>[...new Set(v)]),
 locationMode:z.enum(['EXACT','APPROXIMATE','HIDDEN']).default('HIDDEN'),exactPoint:coordinate.optional(),approximatePoint:coordinate.optional(),
 media:z.array(z.object({mediaId:boundedText(120),alt:boundedText(300),attribution:boundedText(1000),rightsEvidence:boundedText(4000)}).strict()).max(12).default([]),
 bestMonths:z.array(z.number().int().min(1).max(12)).max(12).default([]).transform(v=>[...new Set(v)]),
 accessNotes:boundedText(4000).optional(),safetyNotes:boundedText(4000).optional(),photographyNotes:boundedText(4000).optional(),
 shortTrip:z.boolean().default(false),editorPick:z.boolean().default(false),featuredOrder:z.number().int().min(0).max(10000).optional(),
 popular:z.boolean().default(false),popularityEvidence:boundedText(4000).optional(),
}).strict().superRefine((v,c)=>{
 if(v.locationMode==='EXACT'&&!v.exactPoint)c.addIssue({code:'custom',path:['exactPoint'],message:'مختصات دقیق لازم است'});
 if(v.locationMode==='APPROXIMATE'&&!v.approximatePoint)c.addIssue({code:'custom',path:['approximatePoint'],message:'نقطه عمومی تقریبی باید مستقلاً تأیید شود'});
 if(v.popular&&!v.popularityEvidence)c.addIssue({code:'custom',path:['popularityEvidence'],message:'شاهد پربازدید بودن لازم است'});
 if(new Set(v.media.map(m=>m.mediaId)).size!==v.media.length)c.addIssue({code:'custom',path:['media'],message:'رسانه تکراری است'});
});
export type DestinationInput=z.infer<typeof destinationSchema>;
export const parseDestination=(input:unknown)=>destinationSchema.parse(input);
export function validateDestinationPublication(value:DestinationInput){for(const key of ['introduction','body','sourceDescription','checkedDate'] as const)if(!value[key])throw new Error('INCOMPLETE_PUBLICATION');}
export function releasedLocation(value:DestinationInput):ReleasedLocation{
 if(value.locationMode==='HIDDEN')return {mode:'HIDDEN'};
 return {mode:value.locationMode,point:value.locationMode==='EXACT'?value.exactPoint!:value.approximatePoint!};
}
export function publicDestinationDefinition(value:DestinationInput){
 const {exactPoint:_exact,approximatePoint:_approx,sourceEvidence:_source,popularityEvidence:_popular,locationMode:_mode,media,...rest}=value;
 void _exact;void _approx;void _source;void _popular;void _mode;
 return {...rest,location:releasedLocation(value),media:media.map(({rightsEvidence:_rights,...m})=>{void _rights;return m;})};
}
export type PublicDestinationDefinition=ReturnType<typeof publicDestinationDefinition>;
