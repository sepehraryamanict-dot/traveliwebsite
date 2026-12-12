import {discoverableGalleryWhere} from './catalog-eligibility';
import {Prisma,type PrismaClient} from '@prisma/client';
import {photoDefinition,photoMoveCommand,photoTransition,type PhotoDefinition} from './commerce-domain';
import type {OriginalStorage} from './original-storage';
import {lockPhotoOffer,photoActor,photoAudit,type PhotoTx} from './photo-locks';
import {money} from '../payments/money';

const include={galleryItem:{include:{gallery:true}},publishedRevision:true} as const;
type Row=Prisma.PhotoOfferGetPayload<{include:typeof include}>;
const json=(value:unknown)=>value as Prisma.InputJsonValue;
function adminView(row:Row){return {id:row.id,galleryItemId:row.galleryItemId,state:row.state,version:row.version,definition:photoDefinition.parse(row.definition),publishedRevisionId:row.publishedRevisionId,publishedAt:row.publishedAt?.toISOString()??null};}
function publicView(row:Row){
 if(!row.publishedRevision||['Archived','Unpublished'].includes(row.state)||!['LEGACY','Published'].includes(row.galleryItem.catalogStatus)||(row.galleryItem.catalogStatus==='Published'&&(!row.galleryItem.publishedAt||(process.env.NODE_ENV==='production'&&row.galleryItem.isSample))))return null;
 const {originalMediaId:_,...definition}=photoDefinition.parse(row.publishedRevision.definition);void _;
 return {id:row.id,galleryItemId:row.galleryItemId,revisionId:row.publishedRevision.id,...definition,publicPreview:row.galleryItem.publicPreview,requiredEntitlement:row.galleryItem.gallery.entitlementCode,licenseType:'NON_EXCLUSIVE' as const,deliveryPolicy:'PURCHASED_ORIGINAL' as const};
}
/** Caller holds the user lock; this serializes quote confirmation with publication changes. */
export async function publishedPhoto(tx:PhotoTx,id:string){
 await lockPhotoOffer(tx,id);const row=await tx.photoOffer.findUnique({where:{id},include});
 if(!row?.publishedRevision||['Archived','Unpublished'].includes(row.state)||!await tx.galleryItem.count({where:{id:row.galleryItemId,...discoverableGalleryWhere()}}))throw new Error('NOT_SELLABLE');
 return {id:row.id,galleryItemId:row.galleryItemId,revisionId:row.publishedRevision.id,definition:photoDefinition.parse(row.publishedRevision.definition),requiredEntitlement:row.galleryItem.gallery.entitlementCode};
}
export class PhotoOffersRepository{
 constructor(private database:PrismaClient,private storage:OriginalStorage,private settlementCurrency:string){}
 private async definition(tx:PhotoTx,galleryItemId:string,input:unknown){
  const definition=photoDefinition.parse(input);money(definition.priceMinor,definition.currency,this.settlementCurrency);
  const item=await tx.galleryItem.findUnique({where:{id:galleryItemId},include:{gallery:true}});
  if(!item||!['gallery.public','gallery.vip'].includes(item.gallery.entitlementCode))throw new Error('NOT_SELLABLE');
  const media=await tx.mediaAsset.findUnique({where:{id:definition.originalMediaId}});const candidate=this.storage.candidates().find(entry=>entry.key===media?.storageKey);
  if(!media||media.visibility!=='private'||!candidate||candidate.mimeType!==media.mimeType)throw new Error('INVALID_MEDIA');return definition;
 }
 private async row(tx:PhotoTx,id:string){const row=await tx.photoOffer.findUnique({where:{id},include});if(!row)throw new Error('NOT_FOUND');return row;}
 private async revision(tx:PhotoTx,actorId:string,offerId:string,version:number,state:string,definition:PhotoDefinition){
  return tx.photoOfferRevision.create({data:{offerId,version,state,definition:json(definition),originalMediaId:definition.originalMediaId,authorId:actorId}});
 }
 async registerOriginal(actorId:string,key:string){
  return this.database.$transaction(async tx=>{
   await photoActor(tx,actorId,true);const candidate=this.storage.candidates().find(entry=>entry.key===key);
   if(!candidate||key.length>240||!['image/svg+xml','image/jpeg','image/png'].includes(candidate.mimeType))throw new Error('INVALID_MEDIA');
   const media=await tx.mediaAsset.upsert({where:{storageKey:key},create:{storageKey:key,mimeType:candidate.mimeType,alt:candidate.alt,visibility:'private'},update:{}});
   if(media.visibility!=='private'||media.mimeType!==candidate.mimeType)throw new Error('INVALID_MEDIA');await photoAudit(tx,actorId,'photo_original.selected',media.id,{provider:this.storage.name});return {id:media.id,alt:media.alt,mimeType:media.mimeType};
  });
 }
 async create(actorId:string,galleryItemId:string,input:unknown){
  try{return await this.database.$transaction(async tx=>{
   await photoActor(tx,actorId,true);const definition=await this.definition(tx,galleryItemId,input);
   const row=await tx.photoOffer.create({data:{galleryItemId,createdById:actorId,definition:json(definition)},include});
   const revision=await this.revision(tx,actorId,row.id,1,'Draft',definition);await photoAudit(tx,actorId,'photo_offer.created',row.id,{before:'NONE',after:'Draft',revisionId:revision.id,version:1});return adminView(row);
  });}catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002')throw new Error('DUPLICATE_PHOTO');throw error;}
 }
 async edit(actorId:string,id:string,expectedVersion:number,input:unknown){
  return this.database.$transaction(async tx=>{
   await photoActor(tx,actorId,true);await lockPhotoOffer(tx,id);const row=await this.row(tx,id);
   if(row.version!==expectedVersion)throw new Error('CONFLICT');if(row.state==='Archived')throw new Error('INVALID_TRANSITION');
   const definition=await this.definition(tx,row.galleryItemId,input);const version=row.version+1;
   const revision=await this.revision(tx,actorId,id,version,'Draft',definition);
   const updated=await tx.photoOffer.update({where:{id},data:{definition:json(definition),state:'Draft',version},include});
   await photoAudit(tx,actorId,'photo_offer.revised',id,{before:row.state,after:'Draft',version,revisionId:revision.id});return adminView(updated);
  });
 }
 async move(actorId:string,id:string,input:unknown){
  const command=photoMoveCommand.parse(input);return this.database.$transaction(async tx=>{
   await photoActor(tx,actorId,true);await lockPhotoOffer(tx,id);const row=await this.row(tx,id);
   if(row.version!==command.expectedVersion)throw new Error('CONFLICT');photoTransition(row.state,command.next,!!row.publishedRevisionId);
   const definition=command.next==='Published'?await this.definition(tx,row.galleryItemId,row.definition):photoDefinition.parse(row.definition);const version=row.version+1;
   const revision=await this.revision(tx,actorId,id,version,command.next,definition);
   const publication=command.next==='Published'?{publishedRevisionId:revision.id,publishedAt:new Date()}:command.next==='Unpublished'?{publishedRevisionId:null,publishedAt:null}:{};
   const updated=await tx.photoOffer.update({where:{id},data:{state:command.next,version,...publication},include});
   await photoAudit(tx,actorId,'photo_offer.transition',id,{before:row.state,after:command.next,version,revisionId:revision.id,reason:command.reason});return adminView(updated);
  });
 }
 async adminRead(actorId:string,id:string){return this.database.$transaction(async tx=>{await photoActor(tx,actorId,true);return adminView(await this.row(tx,id));});}
 async adminList(actorId:string,query=''){
  if(query.length>120)throw new Error('VALIDATION');return this.database.$transaction(async tx=>{await photoActor(tx,actorId,true);const rows=await tx.photoOffer.findMany({where:query?{id:query}:undefined,include,orderBy:[{updatedAt:'desc'},{id:'desc'}],take:100});return rows.map(row=>({id:row.id,galleryItemId:row.galleryItemId,title:photoDefinition.parse(row.definition).title,state:row.state,version:row.version,published:!!row.publishedRevisionId}));});
 }
 async choices(actorId:string){return this.database.$transaction(async tx=>{await photoActor(tx,actorId,true);const items=await tx.galleryItem.findMany({where:{offer:null,gallery:{entitlementCode:{in:['gallery.public','gallery.vip']}}},select:{id:true,title:true},orderBy:{id:'asc'}});return {items,originals:this.storage.candidates()};});}
 async publicList(){return (await this.database.photoOffer.findMany({where:{publishedRevisionId:{not:null},state:{notIn:['Archived','Unpublished']},galleryItem:discoverableGalleryWhere()},include,orderBy:{id:'asc'}})).map(publicView).filter((row):row is NonNullable<typeof row>=>row!==null);}
 async publicDetail(galleryItemId:string){const row=await this.database.photoOffer.findUnique({where:{galleryItemId,galleryItem:discoverableGalleryWhere()},include});return row?publicView(row):null;}
}
