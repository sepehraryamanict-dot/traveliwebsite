import {Prisma,type PrismaClient} from '@prisma/client';
import {syncPublicSearchSource} from '../../search/infrastructure/search-projection';
import {bumpPublicReadVersion} from '../../operations/public-read-version';
import {z} from 'zod';
import {states,transition,type ContentState} from '../../content/domain/workflow';
import {parseDestination,validateDestinationPublication,type DestinationInput} from '../domain/destination';
import {requireGeographyAdmin,validateCityPlaceIds} from '../infrastructure/geography';
import {normalizePlaceSearch} from '../domain/discovery';
import {destinationMediaProvider} from '../media';
const json=(v:unknown)=>v as Prisma.InputJsonValue;
function mapped(error:unknown):never{if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002')throw new Error('DUPLICATE_DESTINATION');throw error;}
export class DestinationService{
 constructor(private database:PrismaClient,private observer?:(paths:string[])=>Promise<void>){}
 async list(actor:{id:string}){return this.database.$transaction(async tx=>{await requireGeographyAdmin(tx,actor);return tx.destination.findMany({orderBy:{updatedAt:'desc'},take:200});});}
 async get(actor:{id:string},id:string){return this.database.$transaction(async tx=>{await requireGeographyAdmin(tx,actor);return tx.destination.findUniqueOrThrow({where:{id}});});}
 async create(actor:{id:string},input:unknown){const value=parseDestination(input);try{return await this.database.$transaction(async tx=>{
 await requireGeographyAdmin(tx,actor);await this.references(tx,value);
 const row=await tx.destination.create({data:{slug:value.slug,kind:value.kind,definition:json(value),createdById:actor.id}});
 await tx.destinationRevision.create({data:{destinationId:row.id,version:1,state:'Draft',definition:json(value),authorId:actor.id}});
 await tx.auditEvent.create({data:{actorId:actor.id,resourceId:row.id,action:'destination.created',metadata:{version:1}}});return row;
 });}catch(e){return mapped(e);}}
 async edit(actor:{id:string},id:string,version:number,input:unknown){return this.mutate(actor,id,version,{value:parseDestination(input)});}
 async move(actor:{id:string},id:string,version:number,next:ContentState){z.enum(states).parse(next);return this.mutate(actor,id,version,{next});}
 private async references(tx:Prisma.TransactionClient,value:DestinationInput){
 const ids=[...new Set([value.primaryPlaceId,...value.nearbyCityIds])];await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "TravelPlace" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR SHARE`);
 const primary=await tx.travelPlace.findUnique({where:{id:value.primaryPlaceId},include:{country:true,parent:true}});
 if(!primary||primary.status!=='ACTIVE'||primary.country.status!=='ACTIVE'||(primary.parent&&primary.parent.status!=='ACTIVE')||!(value.kind==='CITY'?primary.kind==='CITY':['CITY','REGION'].includes(primary.kind)))throw new Error('INVALID_GEOGRAPHY');
 await validateCityPlaceIds(tx,value.nearbyCityIds);
  for(const image of value.media){const asset=await tx.mediaAsset.findUnique({where:{id:image.mediaId}});if(!asset||asset.visibility!=='public'||!destinationMediaProvider.supports(asset.storageKey))throw new Error('UNVERIFIED_DESTINATION_MEDIA');}
 return primary;
 }
 private async mutate(actor:{id:string},id:string,version:number,change:{value?:DestinationInput;next?:ContentState}){
 z.number().int().positive().parse(version);
 try{const result=await this.database.$transaction(async tx=>{
  await requireGeographyAdmin(tx,actor);await tx.$queryRaw`SELECT "id" FROM "Destination" WHERE "id"=${id} FOR UPDATE`;
  const current=await tx.destination.findUniqueOrThrow({where:{id}});if(current.version!==version)throw new Error('CONFLICT');
  const value=change.value??parseDestination(current.definition);
  if(value.kind!==current.kind)throw new Error('IDENTITY_CONFLICT');
  const next=change.value?'Draft':change.next==='Archived'&&current.publishedAt?'Archived':transition(current.state as ContentState,change.next!,['Admin']);
  // Withdrawal must remain possible when a later draft's city/media is revoked.
  if(change.value)await this.references(tx,value);
  const primary=next==='Published'?await this.references(tx,value):null;
  if(next==='Published')validateDestinationPublication(value);
  const snapshot=primary?{...value,geography:{primary:{id:primary.id,kind:primary.kind,name:primary.name,slug:primary.slug},country:{id:primary.country.id,name:primary.country.name},...(primary.parent?.kind==='REGION'?{region:{id:primary.parent.id,name:primary.parent.name}}:{})}}:value;
  // geography is trusted snapshot metadata, not editable DestinationInput.
  const updated=await tx.destination.updateMany({where:{id,version},data:{slug:value.slug,definition:json(value),version:{increment:1},state:next}});if(updated.count!==1)throw new Error('CONFLICT');
  const revision=await tx.destinationRevision.create({data:{destinationId:id,version:version+1,state:next,definition:json(next==='Published'?snapshot:value),authorId:actor.id}});
  if(next==='Published'&&primary){
   await tx.destination.update({where:{id},data:{publishedRevisionId:revision.id,publishedSlug:value.slug,publishedAt:new Date(),publishedCityId:value.kind==='CITY'?primary.id:null,publishedSearchText:normalizePlaceSearch([value.title,value.introduction,primary.name,...primary.aliases,primary.country.name,...primary.country.aliases,primary.parent?.name].filter(Boolean).join(' ')),publishedFeaturedOrder:value.featuredOrder??10000}});
   await tx.publishedDestinationPlace.deleteMany({where:{destinationId:id}});
   const links=[{placeId:primary.countryId,role:'COUNTRY'},...(primary.parent?.kind==='REGION'?[{placeId:primary.parent.id,role:'REGION'}]:[]),{placeId:primary.id,role:primary.kind},...value.nearbyCityIds.map(placeId=>({placeId,role:'NEARBY_CITY'}))];
   await tx.publishedDestinationPlace.createMany({data:links.map(link=>({...link,destinationId:id,revisionId:revision.id})),skipDuplicates:true});
  }
  if(next==='Archived'){await tx.publishedDestinationPlace.deleteMany({where:{destinationId:id}});await tx.destination.update({where:{id},data:{publishedRevisionId:null,publishedSlug:null,publishedAt:null,publishedCityId:null,publishedSearchText:null,publishedFeaturedOrder:null}});}
  await tx.auditEvent.create({data:{actorId:actor.id,resourceId:id,action:`destination.${change.value?'revised':next}`,metadata:{version:version+1}}});
  await syncPublicSearchSource(tx,'destination',id);
  await bumpPublicReadVersion(tx,'destination-menu:fa');
  return {row:await tx.destination.findUniqueOrThrow({where:{id}}),oldSlug:current.publishedSlug};
 });
 if(change.next==='Published'||change.next==='Archived')await this.observer?.(['/fa/destinations','/fa','/sitemap.xml',...[result.oldSlug,result.row.publishedSlug].flatMap(s=>s?[`/fa/destinations/${s}`]:[])]);
 return result.row;}catch(e){return mapped(e);}
 }
}
