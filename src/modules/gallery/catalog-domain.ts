import {z} from 'zod';
import type {GalleryAccess} from './discovery';
const ref=z.string().trim().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
const slug=z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const normalize=(value:string)=>value.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک');
const text=(max:number)=>z.string().trim().min(1).max(max).transform(normalize);
export const categoryInput=z.object({id:ref.optional(),slug,code:ref,name:text(180),description:z.string().trim().max(1000).default(''),active:z.boolean().default(true),sortOrder:z.number().int().min(0).max(10000).default(0)}).strict();
export const photoCatalogInput=z.object({
 id:ref.optional(),expectedVersion:z.number().int().min(1).default(1),title:text(180),publicPreview:text(1000),protectedBody:text(20000),alt:text(300),
 galleryId:z.enum(['public','vip','exclusive']),categoryId:ref.optional(),mediaId:ref,previewMediaId:ref.optional(),blurredMediaId:ref.optional(),lowResMediaId:ref.optional(),
 primaryDestinationId:ref.optional(),relatedDestinationIds:z.array(ref).max(12).default([]),narrativeIds:z.array(ref).max(12).default([]),tags:z.array(slug).max(20).default([]),
 captureDate:z.iso.date().optional(),camera:z.string().trim().max(180).optional(),lens:z.string().trim().max(180).optional(),featuredOrder:z.number().int().min(0).max(10000).optional(),isSample:z.boolean().default(true),
}).strict().superRefine((value,ctx)=>{
 for(const key of ['relatedDestinationIds','narrativeIds','tags'] as const)if(new Set(value[key]).size!==value[key].length)ctx.addIssue({code:'custom',path:[key],message:'مقدار تکراری است'});
 if(value.primaryDestinationId&&value.relatedDestinationIds.includes(value.primaryDestinationId))ctx.addIssue({code:'custom',path:['relatedDestinationIds'],message:'مقصد اصلی در مقصدهای مرتبط تکرار نشود'});
 for(const key of ['previewMediaId','blurredMediaId','lowResMediaId'] as const)if(value[key]&&value[key]===value.mediaId)ctx.addIssue({code:'custom',path:[key],message:'اصل عکس نباید پیش‌نمایش باشد'});
});
export type PhotoCatalogInput=z.infer<typeof photoCatalogInput>;
const querySchema=z.object({access:z.enum(['public','vip','exclusive']).optional(),category:slug.optional(),q:z.string().trim().max(120).transform(normalize).optional(),destination:ref.optional(),tag:slug.optional(),sort:z.enum(['newest','oldest','featured']).default('newest'),page:z.coerce.number().int().min(1).max(100000).default(1)});
export type CatalogQuery=z.infer<typeof querySchema>&{invalid:boolean};
export function catalogQuery(input:Record<string,string|string[]|undefined>):CatalogQuery{const clean=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,value===''?undefined:value]));const parsed=querySchema.safeParse(clean);return parsed.success?{...parsed.data,invalid:false}:{sort:'newest',page:1,invalid:true};}
export function catalogHref(query:Partial<CatalogQuery>={},path='/fa/gallery',anchor='gallery-catalog'){
 const params=new URLSearchParams();for(const key of ['access','category','q','destination','tag','sort','page'] as const){const value=query[key];if(value!==undefined&&value!==''&&!(key==='page'&&value===1)&&!(key==='sort'&&value==='newest'))params.set(key,String(value));}
 return path+(params.size?'?'+params:'')+(anchor?'#'+anchor:'');
}
export function previewVariant(access:GalleryAccess,entitled:boolean){return access==='public'?'previewMediaId':!entitled?'blurredMediaId':access==='exclusive'?'lowResMediaId':'previewMediaId';}
export function assertCatalogTransition(current:string,next:string){const allowed:Record<string,string[]>={LEGACY:['Draft'],Draft:['Review','Archived'],Review:['Draft','Published'],Published:['Unpublished'],Unpublished:['Draft','Review','Archived'],Archived:['Draft']};if(!allowed[current]?.includes(next))throw new Error('INVALID_TRANSITION');return next;}
