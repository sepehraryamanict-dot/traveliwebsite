import {z} from 'zod';
export const journeyCollections=[{id:'places',title:'آدم‌ها و شهرها'},{id:'slow',title:'راه‌های آرام'},{id:'nature',title:'طبیعت و مسیر'}] as const;
export type JourneyCollectionId=typeof journeyCollections[number]['id'];
const short=z.string().trim().min(1).max(180);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{const parsed=new Date(`${value}T00:00:00Z`);return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;},'INVALID_DATE');
export const narrativePhotoSchema=z.object({mediaId:z.string().trim().min(1).max(120),alt:z.string().trim().min(1).max(300),caption:z.string().trim().max(600).optional(),credit:z.string().trim().max(180).optional()});
export const narrativeChapterSchema=z.object({id:z.string().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),title:short,body:z.string().trim().min(1).max(12000),photos:z.array(narrativePhotoSchema).max(6).default([])});
export const narrativeEditorialSchema=z.object({
 collectionIds:z.array(z.enum(['places','slow','nature'])).max(3).refine(ids=>new Set(ids).size===ids.length,'DUPLICATE_COLLECTION').default([]),
 author:z.object({name:short,bio:z.string().trim().max(1200).optional()}).optional(),
 travel:z.object({destination:short.optional(),startDate:date.optional(),endDate:date.optional(),duration:short.optional(),season:short.optional()}).refine(value=>!value.startDate||!value.endDate||value.endDate>=value.startDate,'INVALID_DATE_ORDER').optional(),
 chapters:z.array(narrativeChapterSchema).max(12).refine(items=>new Set(items.map(item=>item.id)).size===items.length,'DUPLICATE_CHAPTER').default([]),
}).refine(value=>value.chapters.reduce((count,chapter)=>count+chapter.photos.length,0)<=40,'TOO_MANY_PHOTOS');
export type NarrativeEditorial=z.infer<typeof narrativeEditorialSchema>;
export type NarrativeChapter=z.infer<typeof narrativeChapterSchema>;
export type NarrativePhoto=z.infer<typeof narrativePhotoSchema>;
export function parseJourneyCollection(value:unknown):JourneyCollectionId|undefined{return typeof value==='string'&&journeyCollections.some(item=>item.id===value)?value as JourneyCollectionId:undefined;}
export function narrativeMediaIds(item:{coverMediaId?:string;editorial?:NarrativeEditorial}):string[]{return [...new Set([item.coverMediaId,...(item.editorial?.chapters??[]).flatMap(chapter=>chapter.photos.map(photo=>photo.mediaId))].filter((id):id is string=>!!id))];}
export function narrativeSearchText(item:{body:string;editorial?:NarrativeEditorial}):string{return [item.body,item.editorial?.author?.name,item.editorial?.travel?.destination,...(item.editorial?.chapters??[]).flatMap(chapter=>[chapter.title,chapter.body,...chapter.photos.flatMap(photo=>[photo.alt,photo.caption])])].filter(Boolean).join('\n');}
