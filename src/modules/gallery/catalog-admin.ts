import {LocalMediaProvider} from './media';
import {randomUUID} from 'node:crypto';
import type {PrismaClient,Prisma} from '@prisma/client';
import {categoryInput,photoCatalogInput,assertCatalogTransition} from './catalog-domain';
import {photoActor,photoAudit} from './photo-locks';
async function references(tx:Prisma.TransactionClient,input:ReturnType<typeof photoCatalogInput.parse>){
 if(!await tx.gallery.findUnique({where:{id:input.galleryId}}))throw new Error('INVALID_REFERENCE');
 if(input.categoryId&&!await tx.photoCategory.findFirst({where:{id:input.categoryId,active:true}}))throw new Error('INVALID_REFERENCE');
 const media=[input.mediaId,input.previewMediaId,input.blurredMediaId,input.lowResMediaId].filter((v):v is string=>!!v);
 if(await tx.mediaAsset.count({where:{id:{in:[...new Set(media)]},mimeType:{startsWith:'image/'}}})!==new Set(media).size)throw new Error('INVALID_REFERENCE');
 const destinations=[input.primaryDestinationId,...input.relatedDestinationIds].filter((v):v is string=>!!v);
 if(await tx.destination.count({where:{id:{in:destinations},publishedAt:{not:null},publishedSlug:{not:null},publishedRevision:{state:'Published'}}})!==destinations.length)throw new Error('INVALID_REFERENCE');
 if(await tx.narrative.count({where:{id:{in:input.narrativeIds},publishedRevision:{state:'Published'},publishedAt:{not:null}}})!==input.narrativeIds.length)throw new Error('INVALID_REFERENCE');
}
export class GalleryCatalogAdmin {
 constructor(private client:PrismaClient){}
 async saveCategory(actorId:string,input:unknown){const data=categoryInput.parse(input);return this.client.$transaction(async tx=>{
 await photoActor(tx,actorId,true);const {id,...fields}=data;
 const row=id?await tx.photoCategory.update({where:{id},data:fields}):await tx.photoCategory.create({data:fields});
 await photoAudit(tx,actorId,'gallery.category.saved',row.id);return row;
 });}
 async savePhoto(actorId:string,input:unknown){const value=photoCatalogInput.parse(input);return this.client.$transaction(async tx=>{
 await photoActor(tx,actorId,true);if(value.id)await tx.$queryRaw`SELECT id FROM "GalleryItem" WHERE id=${value.id} FOR UPDATE`;
 const current=value.id?await tx.galleryItem.findUnique({where:{id:value.id}}):null;
 if(value.id&&(!current||current.catalogVersion!==value.expectedVersion))throw new Error('CONFLICT');
 if(current&&['Published','Review'].includes(current.catalogStatus))throw new Error('INVALID_TRANSITION');
 await references(tx,value);
 const {id,expectedVersion,primaryDestinationId,relatedDestinationIds,narrativeIds,tags,captureDate,...fields}=value;void expectedVersion;
 const data={...fields,catalogStatus:'Draft',captureDate:captureDate?new Date(captureDate+'T00:00:00Z'):null,categoryId:fields.categoryId??null,previewMediaId:fields.previewMediaId??null,blurredMediaId:fields.blurredMediaId??null,lowResMediaId:fields.lowResMediaId??null,featuredOrder:fields.featuredOrder??null,camera:fields.camera??null,lens:fields.lens??null};
 const row=current?await tx.galleryItem.update({where:{id:current.id},data:{...data,catalogVersion:{increment:1}}}):await tx.galleryItem.create({data:{id:id??randomUUID(),...data}});
 await tx.photoDestination.deleteMany({where:{galleryItemId:row.id}});await tx.photoNarrative.deleteMany({where:{galleryItemId:row.id}});await tx.photoTagAssignment.deleteMany({where:{galleryItemId:row.id}});
 if(primaryDestinationId)await tx.photoDestination.create({data:{galleryItemId:row.id,destinationId:primaryDestinationId,role:'PRIMARY'}});
 for(const destinationId of relatedDestinationIds)await tx.photoDestination.create({data:{galleryItemId:row.id,destinationId,role:'RELATED'}});
 for(const narrativeId of narrativeIds)await tx.photoNarrative.create({data:{galleryItemId:row.id,narrativeId}});
 for(const slug of tags){const tag=await tx.photoTag.upsert({where:{slug},create:{slug,name:slug},update:{}});if(!tag.active)throw new Error('INVALID_REFERENCE');await tx.photoTagAssignment.create({data:{galleryItemId:row.id,tagId:tag.id}});}
 await photoAudit(tx,actorId,'gallery.photo.saved',row.id,{version:row.catalogVersion});return row;
 });}
 async move(actorId:string,id:string,expectedVersion:number,next:string){
 if(!Number.isSafeInteger(expectedVersion)||expectedVersion<1||id.length>120)throw new Error('VALIDATION');
 return this.client.$transaction(async tx=>{
 await photoActor(tx,actorId,true);await tx.$queryRaw`SELECT id FROM "GalleryItem" WHERE id=${id} FOR UPDATE`;
 const row=await tx.galleryItem.findUniqueOrThrow({where:{id},include:{category:true,gallery:true,destinations:true,media:true,previewMedia:true,blurredMedia:true,lowResMedia:true}});
 if(row.catalogVersion!==expectedVersion)throw new Error('CONFLICT');assertCatalogTransition(row.catalogStatus,next);
 if(next==='Published'){
  if(!row.isSample)throw new Error('MEDIA_PROVIDER_UNAVAILABLE');
  if(!row.category?.active||!row.alt||!row.previewMediaId||row.media.visibility!=='private'||row.destinations.filter(d=>d.role==='PRIMARY').length!==1)throw new Error('INCOMPLETE_PUBLICATION');
  if(row.gallery.entitlementCode==='gallery.vip'&&!row.blurredMediaId)throw new Error('INCOMPLETE_PUBLICATION');
  if(row.gallery.entitlementCode==='gallery.exclusive'&&(!row.lowResMediaId||!row.blurredMediaId))throw new Error('INCOMPLETE_PUBLICATION');
    const variants=[row.previewMedia,...(row.gallery.entitlementCode!=='gallery.public'?[row.blurredMedia]:[]),...(row.gallery.entitlementCode==='gallery.exclusive'?[row.lowResMedia]:[])];
  for(const variant of variants){if(!variant||variant.storageKey===row.media.storageKey)throw new Error('INCOMPLETE_PUBLICATION');await new LocalMediaProvider().read(variant.storageKey);}
  const destinations=await tx.destination.count({where:{id:{in:row.destinations.map(d=>d.destinationId)},publishedRevision:{state:'Published'},publishedAt:{not:null}}});if(destinations!==row.destinations.length)throw new Error('INVALID_REFERENCE');
 }
 const updated=await tx.galleryItem.update({where:{id},data:{catalogStatus:next,catalogVersion:{increment:1},...(next==='Published'?{publishedAt:new Date()}:{} )}});
 await photoAudit(tx,actorId,'gallery.photo.transition',id,{from:row.catalogStatus,to:next,version:updated.catalogVersion});return updated;
 });}
 async read(actorId:string){return this.client.$transaction(async tx=>{await photoActor(tx,actorId,true);const [items,categories,media,destinations,narratives]=await Promise.all([
 tx.galleryItem.findMany({take:100,orderBy:{id:'asc'},include:{destinations:true,narrativeLinks:true,tags:{include:{tag:true}}}}),tx.photoCategory.findMany({orderBy:{sortOrder:'asc'}}),tx.mediaAsset.findMany({select:{id:true,alt:true,mimeType:true},take:500}),tx.destination.findMany({where:{publishedAt:{not:null},publishedRevision:{state:'Published'}},select:{id:true,slug:true},take:500}),tx.narrative.findMany({where:{publishedAt:{not:null},publishedRevision:{state:'Published'}},select:{id:true,slug:true},take:500})]);return {items,categories,media,destinations,narratives};});}
}

