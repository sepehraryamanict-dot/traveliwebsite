import {cache} from 'react';
import type {PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {db} from '../../../lib/db';
import {narrativeInput} from '../domain/validation';
import type {NarrativeKind,NarrativeLink,PublishedNarrative} from '../domain/types';
import {narrativePath} from '../domain/types';
import {contentPublicPath} from '../../content/domain/pages';
import {storefrontPaths} from '../../products/domain/types';
import {tourPublicationSchema} from '../../tours/domain/validation';
import {visibleSupplyIds} from '../../partners/infrastructure/visibility';
export async function readPublishedNarrativesUncached(kind?:NarrativeKind,client:Pick<PrismaClient,'narrative'>=db):Promise<PublishedNarrative[]>{
 const rows=await client.narrative.findMany({where:{locale:'fa',publishedRevisionId:{not:null},publishedAt:{not:null},publishedSlug:{not:null}},select:{id:true,kind:true,publishedAt:true,publishedSlug:true,publishedRevisionId:true,publishedRevision:{select:{definition:true,state:true}}},orderBy:[{publishedAt:'desc'},{id:'asc'}]});
 const approved:PublishedNarrative[]=rows.flatMap(row=>{
  if(!row.publishedAt||!row.publishedSlug||!row.publishedRevisionId||row.publishedRevision?.state!=='Published')return [];
  const parsed=narrativeInput.safeParse(row.publishedRevision.definition);if(!parsed.success||parsed.data.kind!==row.kind||parsed.data.slug!==row.publishedSlug||!narrativePath(row.kind,row.publishedSlug))return [];
  return [{...parsed.data,id:row.id,publishedAt:row.publishedAt}];
 });
 const parents=new Set(approved.filter(row=>row.kind==='JOURNEY').map(row=>row.id));
 return approved.filter(row=>(row.kind==='JOURNEY'||row.journeyIds.some(id=>parents.has(id)))&&(!kind||row.kind===kind));
}
export const readPublishedNarratives=cache((kind?:NarrativeKind)=>readPublishedNarrativesUncached(kind));
export async function getPublishedNarrative(kind:NarrativeKind,slug:string){return (await readPublishedNarratives(kind)).find(row=>row.slug===slug)??null;}
export type PublicNarrativeLink=NarrativeLink&{title:string;href:string};
const publishedTitle=z.object({title:z.string().trim().min(1).max(180)});
export async function readNarrativeLinks(links:NarrativeLink[]):Promise<PublicNarrativeLink[]>{
 if(!links.length)return [];
 const ids=(kind:NarrativeLink['kind'])=>links.filter(item=>item.kind===kind).map(item=>item.id);
 const [products,gallery,content]=await Promise.all([
  ids('product').length?db.product.findMany({where:{id:{in:ids('product')},publishedRevisionId:{not:null},publishedAt:{not:null},publishedSlug:{not:null}},select:{id:true,storefront:true,publishedSlug:true,publishedRevision:{select:{definition:true}}}}):[],
  ids('gallery').length?db.galleryItem.findMany({where:{id:{in:ids('gallery')},gallery:{locale:'fa',entitlementCode:'gallery.public'}},select:{id:true,title:true}}):[],
  ids('news').length||ids('tours').length?db.content.findMany({where:{id:{in:[...ids('news'),...ids('tours')]},kind:{in:['news','tours']},locale:'fa',publishedAt:{not:null},publishedTitle:{not:null},publishedBody:{not:null},publishedRevision:{not:null}},select:{id:true,kind:true,slug:true,publishedTitle:true,publishedTour:true}}):[],
 ]);
 const found=new Map<string,PublicNarrativeLink>(),visibleProducts=await visibleSupplyIds(db,'PRODUCT',products.map(r=>r.id)),visibleTours=await visibleSupplyIds(db,'TOUR',content.filter(r=>r.kind==='tours').map(r=>r.id));
 for(const row of products){if(!visibleProducts.has(row.id))continue;const title=publishedTitle.safeParse(row.publishedRevision?.definition);if(title.success&&row.publishedSlug&&/^[a-z0-9-]{1,120}$/.test(row.publishedSlug))found.set(`product:${row.id}`,{kind:'product',id:row.id,title:title.data.title,href:`${storefrontPaths[row.storefront]}/${row.publishedSlug}`});}
 for(const row of gallery)found.set(`gallery:${row.id}`,{kind:'gallery',id:row.id,title:row.title,href:`/fa/gallery#gallery-${encodeURIComponent(row.id)}`});
 for(const row of content){if(row.kind==='tours'&&(!visibleTours.has(row.id)||(row.publishedTour!=null&&!tourPublicationSchema.safeParse(row.publishedTour).success)))continue;const href=contentPublicPath(row.kind,row.slug);if(href&&row.publishedTitle)found.set(`${row.kind}:${row.id}`,{kind:row.kind as 'news'|'tours',id:row.id,title:row.publishedTitle,href});}
 return links.flatMap(link=>{const item=found.get(`${link.kind}:${link.id}`);return item?[item]:[];});
}
