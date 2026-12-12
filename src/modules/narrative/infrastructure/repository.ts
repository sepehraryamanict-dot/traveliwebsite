import {Prisma,type PrismaClient,type Narrative as Row} from '@prisma/client';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import type {NarrativeRepository,NarrativeChange,NarrativeCoverRegistry} from '../application/repository';
import type {NarrativeInput,NarrativeDocument,NarrativeKind} from '../domain/types';
import {narrativeInput} from '../domain/validation';
import {narrativeMediaIds} from '../domain/editorial';
import {narrativeTransition,type NarrativeState} from '../domain/workflow';
import {validateCityPlaceIds} from '../../destinations/infrastructure/geography';
import {syncPublishedPlaceLinks,clearPublishedPlaceLinks} from '../../destinations/infrastructure/publication-links';
function document(row:Row):NarrativeDocument{return {...narrativeInput.parse(row.definition),id:row.id,state:row.state as NarrativeState,version:row.version,publishedAt:row.publishedAt,publishedSlug:row.publishedSlug};}
function json(input:NarrativeInput){return input as unknown as Prisma.InputJsonValue;}
function mapped(error:unknown):never{
 if(error instanceof Prisma.PrismaClientKnownRequestError){if(error.code==='P2002')throw new Error('DUPLICATE_NARRATIVE');if(error.code==='P2025')throw new Error('NOT_FOUND');}
 throw error;
}
async function validateReferences(tx:Prisma.TransactionClient,input:NarrativeInput,publishing:boolean,covers:NarrativeCoverRegistry){
 await validateCityPlaceIds(tx,input.destinationPlaceIds??[]);
 if(input.journeyIds.length){
  const parents=await tx.$queryRaw<{id:string;kind:string;publishedRevisionId:string|null;publishedAt:Date|null;publishedSlug:string|null}[]>(Prisma.sql`SELECT id,kind,"publishedRevisionId","publishedAt","publishedSlug" FROM "Narrative" WHERE id IN (${Prisma.join([...input.journeyIds].sort())}) ORDER BY id FOR UPDATE`);
  if(parents.length!==input.journeyIds.length||parents.some(row=>row.kind!=='JOURNEY'))throw new Error('INVALID_PARENT');
  if(publishing&&!parents.some(row=>row.publishedRevisionId&&row.publishedAt&&row.publishedSlug))throw new Error('UNPUBLISHED_PARENT');
 }
 for(const mediaId of narrativeMediaIds(input)){const media=await tx.mediaAsset.findFirst({where:{id:mediaId,visibility:'public'},select:{storageKey:true}});if(!media||!covers.supports(media.storageKey))throw new Error('INVALID_MEDIA');}
 for(const link of input.links){
  if(link.kind==='product'){
   const row=await tx.product.findUnique({where:{id:link.id},select:{publishedRevisionId:true,publishedAt:true}});if(!row)throw new Error('INVALID_LINK');if(publishing&&(!row.publishedRevisionId||!row.publishedAt))throw new Error('UNPUBLISHED_LINK');
  }else if(link.kind==='gallery'){
   const row=await tx.galleryItem.findFirst({where:{id:link.id,gallery:{locale:'fa',entitlementCode:'gallery.public'}},select:{id:true}});if(!row)throw new Error('INVALID_LINK');
  }else{
   const row=await tx.content.findFirst({where:{id:link.id,locale:'fa',kind:link.kind},select:{publishedAt:true,publishedTitle:true,publishedBody:true,publishedRevision:true}});if(!row)throw new Error('INVALID_LINK');if(publishing&&(!row.publishedAt||row.publishedTitle===null||row.publishedBody===null||row.publishedRevision===null))throw new Error('UNPUBLISHED_LINK');
  }
 }
}
export class PrismaNarrativeRepository implements NarrativeRepository {
 constructor(private database:PrismaClient,private covers:NarrativeCoverRegistry={supports:()=>false}){}
 async get(id:string){try{return document(await this.database.narrative.findUniqueOrThrow({where:{id}}));}catch(error){return mapped(error);}}
 async list(kind?:NarrativeKind){return (await this.database.narrative.findMany({where:{kind},orderBy:{updatedAt:'desc'}})).map(document);}
 async create(actorId:string,input:NarrativeInput){const parsed=narrativeInput.parse(input);try{return await this.database.$transaction(async tx=>{
  await validateReferences(tx,parsed,false,this.covers);
  const row=await tx.narrative.create({data:{kind:parsed.kind,locale:parsed.locale,slug:parsed.slug,definition:json(parsed),createdById:actorId}});
  await tx.narrativeRevision.create({data:{narrativeId:row.id,version:1,state:'Draft',definition:json(parsed),authorId:actorId}});
  await tx.auditEvent.create({data:{actorId,action:'narrative.created',resourceId:row.id,metadata:{version:1}}});return document(row);
 });}catch(error){return mapped(error);}}
 async mutate(actorId:string,id:string,expectedVersion:number,change:NarrativeChange){try{return await this.database.$transaction(async tx=>{
  const current=await tx.narrative.findUniqueOrThrow({where:{id}});if(current.version!==expectedVersion)throw new Error('CONFLICT');
  const input=narrativeInput.parse(change.kind==='edit'?{...change.input,kind:current.kind}:current.definition);
  const next=change.kind==='edit'?'Draft':change.next==='Archived'&&current.publishedAt?'Archived':narrativeTransition(current.state as NarrativeState,change.next,['Admin']);
  if(change.kind==='edit'||next==='Published')await validateReferences(tx,input,next==='Published',this.covers);
  const changed=await tx.narrative.updateMany({where:{id,version:expectedVersion},data:{slug:input.slug,definition:json(input),state:next,version:{increment:1}}});if(changed.count!==1)throw new Error('CONFLICT');
  const row=await tx.narrative.findUniqueOrThrow({where:{id}});
  const revision=await tx.narrativeRevision.create({data:{narrativeId:id,version:row.version,state:next,definition:json(input),authorId:actorId}});
  if(next==='Published')await tx.narrative.update({where:{id},data:{publishedRevisionId:revision.id,publishedSlug:input.slug,publishedAt:new Date()}});
  if(next==='Archived')await tx.narrative.update({where:{id},data:{publishedRevisionId:null,publishedSlug:null,publishedAt:null}});
  if(next==='Published')await syncPublishedPlaceLinks(tx,{kind:'narrative',id,revisionId:revision.id},input.destinationPlaceIds??[]);
  if(next==='Archived')await clearPublishedPlaceLinks(tx,'narrative',id);
  await tx.auditEvent.create({data:{actorId,action:`narrative.${change.kind==='edit'?'revised':next}`,resourceId:id,metadata:{version:row.version}}});
  await syncPublicSearchSource(tx,'narrative',id);
  return document(await tx.narrative.findUniqueOrThrow({where:{id}}));
 });}catch(error){return mapped(error);}}
}
