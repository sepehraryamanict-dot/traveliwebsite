import {Prisma} from '@prisma/client';
import {productRevisionDefinition,validateProductPublication} from '../../products/infrastructure/repository';
import {storefrontPaths} from '../../products/domain/types';
import {parseTourPublication} from '../../tours/domain/validation';
import {validateTourExperiences} from '../../tours/infrastructure/references';
import {parseAccommodation,validatePublication} from '../../accommodations/domain/validation';
import {validateReferences as validateStayReferences} from '../../accommodations/infrastructure/references';
import {accommodationMediaProvider} from '../../accommodations/media';
import {validateCityPlaceIds} from '../../destinations/infrastructure/geography';
import {syncPublishedPlaceLinks,clearPublishedPlaceLinks} from '../../destinations/infrastructure/publication-links';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import {canonicalJSON} from '../domain/publication';
import type {ListingTarget} from './publication';
type Tx=Prisma.TransactionClient;
const json=(x:unknown)=>x as Prisma.InputJsonValue;
const same=(a:unknown,b:unknown)=>canonicalJSON(a)===canonicalJSON(b);

/** Validate parent dependencies before target locks, matching existing narrative/place writers. */
export async function lockAndValidateTarget(tx:Tx,target:ListingTarget){
 if(target.kind==='PRODUCT'){
  const source=await tx.productRevision.findUnique({where:{id:target.revisionId}});
  if(!source||source.productId!==target.id)throw new Error('INVALID_TARGET');
  const before=await tx.product.findUniqueOrThrow({where:{id:target.id},include:{category:true,souvenirProfile:true}});
  await validateProductPublication(tx,before);
  await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${target.id} FOR UPDATE`;
  const current=await tx.product.findUniqueOrThrow({where:{id:target.id},include:{category:true,souvenirProfile:true}});
  if(current.version!==source.version||!same(productRevisionDefinition(current),source.definition))throw new Error('TARGET_CHANGED');
  if(!['Approved','Published'].includes(current.state)||!['Approved','Published'].includes(source.state))throw new Error('TARGET_NOT_READY');
  return {kind:'PRODUCT' as const,source,current,channel:current.storefront,publicSnapshot:{title:current.title,href:`${storefrontPaths[current.storefront]}/${encodeURIComponent(current.slug)}`}};
 }
 if(target.kind==='TOUR'){
  const source=await tx.contentRevision.findUnique({where:{id:target.revisionId}}),before=await tx.content.findUnique({where:{id:target.id}});
  if(!source||source.contentId!==target.id||!before||before.kind!=='tours'||before.locale!=='fa')throw new Error('INVALID_TARGET');
  const tour=parseTourPublication(source.tourDefinition);await validateCityPlaceIds(tx,tour.destinationPlaceIds??[]);await validateTourExperiences(tx,tour.experienceIds);
  await tx.$queryRaw`SELECT id FROM "Content" WHERE id=${target.id} FOR UPDATE`;
  const current=await tx.content.findUniqueOrThrow({where:{id:target.id}});
  if(current.version!==source.version||current.title!==source.title||current.body!==source.body||!same(current.tourDraft,source.tourDefinition)||current.slug!==before.slug||current.kind!=='tours'||current.locale!=='fa')throw new Error('TARGET_CHANGED');
  if(!['Approved','Published'].includes(current.state)||!['Approved','Published'].includes(source.state))throw new Error('TARGET_NOT_READY');
  return {kind:'TOUR' as const,source,current,channel:'TOURS',publicSnapshot:{title:source.title,href:`/fa/tours/${encodeURIComponent(current.slug)}`}};
 }
 const source=await tx.accommodationRevision.findUnique({where:{id:target.revisionId}});
 if(!source||source.accommodationId!==target.id)throw new Error('INVALID_TARGET');
 const definition=parseAccommodation(source.definition);validatePublication(definition);await validateCityPlaceIds(tx,definition.destinationPlaceIds??[]);await validateStayReferences(tx,definition,true,accommodationMediaProvider);
 await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id=${target.id} FOR UPDATE`;
 const current=await tx.accommodation.findUniqueOrThrow({where:{id:target.id}});
 if(current.version!==source.version||!same(current.definition,source.definition))throw new Error('TARGET_CHANGED');
 if(!['Approved','Published'].includes(current.state)||!['Approved','Published'].includes(source.state))throw new Error('TARGET_NOT_READY');
 return {kind:'STAY' as const,source,current,channel:'STAYS',publicSnapshot:{title:definition.title,href:`/fa/stays/${encodeURIComponent(definition.slug)}`}};
}
type Validated=Awaited<ReturnType<typeof lockAndValidateTarget>>;
export async function stageTarget(tx:Tx,actorId:string,validated:Validated):Promise<ListingTarget>{
 const v=validated,version=v.current.version+1;
 if(v.kind==='PRODUCT'){
  const revision=await tx.productRevision.create({data:{productId:v.current.id,version,state:'Published',definition:v.source.definition as Prisma.InputJsonValue,authorId:actorId}});
  await tx.product.update({where:{id:v.current.id},data:{version,state:'Approved'}});
  return {kind:'PRODUCT',id:v.current.id,revisionId:revision.id};
 }
 if(v.kind==='TOUR'){
  const revision=await tx.contentRevision.create({data:{contentId:v.current.id,version,state:'Published',title:v.source.title,body:v.source.body,tourDefinition:v.source.tourDefinition??Prisma.DbNull,authorId:actorId}});
  await tx.content.update({where:{id:v.current.id},data:{version,state:'Approved'}});
  return {kind:'TOUR',id:v.current.id,revisionId:revision.id};
 }
 const revision=await tx.accommodationRevision.create({data:{accommodationId:v.current.id,version,state:'Published',definition:v.source.definition as Prisma.InputJsonValue,authorId:actorId}});
 await tx.accommodation.update({where:{id:v.current.id},data:{version,state:'Approved'}});
 return {kind:'STAY',id:v.current.id,revisionId:revision.id};
}
export async function publishManagedTarget(tx:Tx,actorId:string,target:ListingTarget,validated:Validated){
 const v=validated,version=v.current.version+1;
 // Aggregate publication is versioned too; the PUBLIC pointer remains the exact pre-approved candidate.
 if(v.kind==='PRODUCT'){
  await tx.product.update({where:{id:target.id},data:{version,state:'Published',publishedRevisionId:target.revisionId,publishedSlug:v.current.slug,publishedAt:new Date()}});
  await tx.productRevision.create({data:{productId:target.id,version,state:'Published',definition:v.source.definition as Prisma.InputJsonValue,authorId:actorId}});
  if(v.current.storefront==='SOUVENIR_SHOP')await syncPublishedPlaceLinks(tx,{kind:'souvenir',id:target.id,revisionId:target.revisionId},v.current.souvenirProfile?.destinationPlaceIds??[]);
  await syncPublicSearchSource(tx,'product',target.id);
 }else if(v.kind==='TOUR'){
  await tx.content.update({where:{id:target.id},data:{version,state:'Published',publishedTitle:v.source.title,publishedBody:v.source.body,publishedRevision:v.source.version,publishedTour:v.source.tourDefinition??Prisma.DbNull,publishedAt:new Date()}});
  await tx.contentRevision.create({data:{contentId:target.id,version,state:'Published',title:v.source.title,body:v.source.body,tourDefinition:v.source.tourDefinition??Prisma.DbNull,authorId:actorId}});
  await syncPublishedPlaceLinks(tx,{kind:'tour',id:target.id,revisionVersion:v.source.version},parseTourPublication(v.source.tourDefinition).destinationPlaceIds??[]);
  await syncPublicSearchSource(tx,'content',target.id);
 }else{
  const definition=parseAccommodation(v.source.definition);
  await tx.accommodation.update({where:{id:target.id},data:{version,state:'Published',publishedRevisionId:target.revisionId,publishedSlug:definition.slug,publishedAt:new Date(),publishedTitle:definition.title,publishedIntroduction:definition.introduction,publishedType:definition.type,publishedDestinationSlug:definition.destinationSlug,publishedDestinationName:definition.destinationName,publishedCapacity:definition.capacity??null,publishedAmenities:definition.amenities}});
  await tx.accommodationRevision.create({data:{accommodationId:target.id,version,state:'Published',definition:json(definition),authorId:actorId}});
  await syncPublishedPlaceLinks(tx,{kind:'stay',id:target.id,revisionId:target.revisionId},definition.destinationPlaceIds??[]);
 }
 await tx.auditEvent.create({data:{actorId,resourceId:target.id,action:'partners.target.published',metadata:{version,approvedRevisionId:target.revisionId}}});
}
export async function clearManagedTarget(tx:Tx,target:ListingTarget){
 // Called only after authorization + target lock. Private drafts/receipts remain untouched.
 if(target.kind==='PRODUCT'){
  await tx.product.update({where:{id:target.id},data:{publishedRevisionId:null,publishedSlug:null,publishedAt:null}});
  await clearPublishedPlaceLinks(tx,'souvenir',target.id);await syncPublicSearchSource(tx,'product',target.id);
 }else if(target.kind==='TOUR'){
  await tx.content.update({where:{id:target.id},data:{publishedTitle:null,publishedBody:null,publishedRevision:null,publishedTour:Prisma.DbNull,publishedAt:null}});
  await clearPublishedPlaceLinks(tx,'tour',target.id);await syncPublicSearchSource(tx,'content',target.id);
 }else{
  await tx.accommodation.update({where:{id:target.id},data:{publishedRevisionId:null,publishedSlug:null,publishedAt:null,publishedTitle:null,publishedIntroduction:null,publishedType:null,publishedDestinationSlug:null,publishedDestinationName:null,publishedCapacity:null,publishedAmenities:[]}});
  await clearPublishedPlaceLinks(tx,'stay',target.id);
 }
}
