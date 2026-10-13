import {db} from '../../../lib/db';
import {narrativeInput} from '../domain/validation';
import {narrativeMediaProvider} from '../media';
import {readNarrativeLinks} from './published';
import type {NarrativeLink} from '../domain/types';
export type NarrativeChoice={value:string;label:string};
export type NarrativeChoices={journeys:NarrativeChoice[];links:NarrativeChoice[];covers:NarrativeChoice[]};
export async function loadNarrativeChoices():Promise<NarrativeChoices>{
 const [journeys,products,gallery,content,media]=await Promise.all([
  db.narrative.findMany({where:{kind:'JOURNEY'},select:{id:true,definition:true,publishedAt:true},orderBy:{updatedAt:'desc'}}),
  db.product.findMany({where:{publishedRevisionId:{not:null},publishedAt:{not:null}},select:{id:true}}),
  db.galleryItem.findMany({where:{gallery:{locale:'fa',entitlementCode:'gallery.public'}},select:{id:true}}),
  db.content.findMany({where:{locale:'fa',kind:{in:['news','tours']},publishedAt:{not:null},publishedTitle:{not:null}},select:{id:true,kind:true}}),
  db.mediaAsset.findMany({where:{visibility:'public'},select:{id:true,alt:true,storageKey:true}}),
 ]);
 const targets:NarrativeLink[]=[...products.map(row=>({kind:'product' as const,id:row.id})),...gallery.map(row=>({kind:'gallery' as const,id:row.id})),...content.map(row=>({kind:row.kind as 'news'|'tours',id:row.id}))];
 const labels={product:'محصول',gallery:'گالری عمومی',news:'خبر',tours:'پیشنهاد سفر'};
 return {journeys:journeys.flatMap(row=>{const parsed=narrativeInput.safeParse(row.definition);return parsed.success?[{value:row.id,label:`${parsed.data.title}${row.publishedAt?' · نسخه منتشرشده دارد':' · هنوز منتشر نشده'}`}]:[];}),links:(await readNarrativeLinks(targets)).map(row=>({value:`${row.kind}:${row.id}`,label:`${labels[row.kind]} · ${row.title}`})),covers:media.filter(row=>narrativeMediaProvider.supports(row.storageKey)).map(row=>({value:row.id,label:row.alt}))};
}
