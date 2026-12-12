import {publishedCatalogWhere as publicWhere} from './catalog-eligibility';
import type {Prisma,PrismaClient} from '@prisma/client';
import {db} from '../../lib/db';
import {hasEntitlement} from '../membership/infrastructure';
import {galleryAccessCodes,type GalleryAccess} from './discovery';
import {catalogReady} from './catalog-schema';
import {previewVariant,type CatalogQuery} from './catalog-domain';
import {readDestinationIndex} from '../destinations/infrastructure/published';
import {readPublishedNarrativesUncached} from '../narrative/infrastructure/published';

const include={gallery:true,category:true,tags:{include:{tag:true}},destinations:true,narrativeLinks:true} as const;
type Row=Prisma.GalleryItemGetPayload<{include:typeof include}>;
export type CatalogPhoto={id:string;title:string;publicPreview:string;alt:string;access:GalleryAccess;category:string|null;categoryName:string|null;tags:string[];locked:boolean;previewAvailable:boolean;mediaUrl?:string;body?:string;publishedAt:string|null;captureDate:string|null;camera:string|null;lens:string|null;primaryDestinationId:string|null;featuredOrder:number|null;isSample:boolean};
export const catalogPageSize=12;

async function project(rows:Row[],userId:string|null){
 const codes=[...new Set(rows.map(row=>row.gallery.entitlementCode))];const grants=new Map(await Promise.all(codes.map(async code=>[code,await hasEntitlement(userId,code)] as const)));
 return rows.flatMap(row=>{
 const access=(Object.keys(galleryAccessCodes) as GalleryAccess[]).find(key=>galleryAccessCodes[key]===row.gallery.entitlementCode);if(!access)return [];
 const entitled=grants.get(row.gallery.entitlementCode)===true;const variant=previewVariant(access,entitled);const mediaId=row[variant];
 return [{id:row.id,title:row.title,publicPreview:row.publicPreview,alt:row.alt,access,category:row.category?.slug??null,categoryName:row.category?.name??null,tags:row.tags.filter(t=>t.tag.active).map(t=>t.tag.slug),locked:!entitled,previewAvailable:!!mediaId,...(mediaId?{mediaUrl:`/api/gallery/${encodeURIComponent(row.id)}/media`}:{}),...(entitled?{body:row.protectedBody}:{}),publishedAt:row.publishedAt?.toISOString()??null,captureDate:row.captureDate?.toISOString()??null,camera:row.camera,lens:row.lens,primaryDestinationId:row.destinations.find(d=>d.role==='PRIMARY')?.destinationId??null,featuredOrder:row.featuredOrder,isSample:row.isSample}];
 });
}
export async function catalogSearch(userId:string|null,query:CatalogQuery,client:PrismaClient=db){
 if(query.invalid)return {items:[] as CatalogPhoto[],total:0,page:1,pageSize:catalogPageSize};
 const where:Prisma.GalleryItemWhereInput={AND:[publicWhere(),{...(query.access?{gallery:{entitlementCode:galleryAccessCodes[query.access]}}:{}),...(query.category?{category:{slug:query.category,active:true}}:{}),...(query.destination?{destinations:{some:{destinationId:query.destination,role:'PRIMARY'}}}:{}),...(query.tag?{tags:{some:{tag:{slug:query.tag,active:true}}}}:{}),...(query.q?{OR:[{title:{contains:query.q,mode:'insensitive'}},{publicPreview:{contains:query.q,mode:'insensitive'}}]}:{})}]};
 const orderBy:Prisma.GalleryItemOrderByWithRelationInput[]=query.sort==='featured'?[{featuredOrder:{sort:'asc',nulls:'last'}},{publishedAt:'desc'},{id:'asc'}]:[{publishedAt:query.sort==='oldest'?'asc':'desc'},{id:'asc'}];
 const [rows,total]=await Promise.all([client.galleryItem.findMany({where,include,orderBy,take:catalogPageSize,skip:(query.page-1)*catalogPageSize}),client.galleryItem.count({where})]);
 return {items:await project(rows,userId),total,page:query.page,pageSize:catalogPageSize};
}
export async function catalogPhoto(userId:string|null,id:string,client:PrismaClient=db){const row=await client.galleryItem.findFirst({where:{id,...publicWhere()},include});return row?(await project([row],userId))[0]??null:null;}
export async function loadGalleryExperience(userId:string|null,query:CatalogQuery,client:PrismaClient=db){
 if(!await catalogReady(client))return null;
 const [result,categories,featuredRows,latestRows,destinations,narratives,publishedTotal]=await Promise.all([
 catalogSearch(userId,query,client),client.photoCategory.findMany({where:{active:true},orderBy:[{sortOrder:'asc'},{id:'asc'}]}),
 client.galleryItem.findMany({where:{...publicWhere(),featuredOrder:{not:null}},include,orderBy:[{featuredOrder:'asc'},{id:'asc'}],take:9}),
 client.galleryItem.findMany({where:publicWhere(),include,orderBy:[{publishedAt:'desc'},{id:'asc'}],take:6}),readDestinationIndex(client),readPublishedNarrativesUncached(undefined,client),client.galleryItem.count({where:publicWhere()})]);
 // Counts only published photos with an approved primary relationship. No invented GPS.
 const groups=await client.photoDestination.groupBy({by:['destinationId'],where:{role:'PRIMARY',galleryItem:publicWhere()},_count:{galleryItemId:true}});
 const counts=new Map(groups.map(g=>[g.destinationId,g._count.galleryItemId]));
 const linkedDestinations=destinations.filter(d=>counts.has(d.id)).map(d=>({id:d.id,title:d.title,href:d.href,geography:d.geography,location:d.location,count:counts.get(d.id)!}));
 const storyIds=await client.photoNarrative.findMany({where:{galleryItem:publicWhere()},select:{narrativeId:true},distinct:['narrativeId'],take:200});
 const linkedStories=narratives.filter(n=>storyIds.some(s=>s.narrativeId===n.id)).slice(0,3).map(n=>({id:n.id,title:n.title,href:`/fa/${n.kind==='JOURNEY'?'journeys':'experiences'}/${n.slug}`}));
 return {result,publishedTotal,categories:categories.map(c=>({id:c.id,slug:c.slug,name:c.name,description:c.description})),featured:await project(featuredRows,userId),latest:await project(latestRows,userId),destinations:linkedDestinations,stories:linkedStories};
}

