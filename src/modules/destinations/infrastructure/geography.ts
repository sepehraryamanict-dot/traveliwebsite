import {Prisma,type PrismaClient} from '@prisma/client';
import {parsePlace,parseLegacyBinding,parseCityPlaceIds,validateHierarchy} from '../domain/validation';
import type {PlaceOption,PlaceIdentity} from '../domain/types';
export async function requireGeographyAdmin(tx:Prisma.TransactionClient,actor:{id:string}){
 await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id"=${actor.id} FOR SHARE`;
 const user=await tx.user.findUnique({where:{id:actor.id},include:{roles:true}});
 if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');
 if(!user.roles.some(r=>r.role==='Admin'||r.role==='Super Admin'))throw new Error('FORBIDDEN');
}
export async function validateCityPlaceIds(tx:Prisma.TransactionClient,input:string[]){
 const ids=parseCityPlaceIds(input);if(!ids.length)return;
 await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "TravelPlace" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR SHARE`);
 if(await tx.travelPlace.count({where:{id:{in:ids},kind:'CITY',status:'ACTIVE'}})!==ids.length)throw new Error('INVALID_CITY');
}
export class GeographyService{
 constructor(private database:PrismaClient){}
 async save(actor:{id:string},input:unknown):Promise<PlaceOption>{
 const value=parsePlace(input);
 return this.database.$transaction(async tx=>{
  await requireGeographyAdmin(tx,actor);
  // All registry mutations acquire the same transaction lock before hierarchy reads.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(73120,1)`;
  // Serialize with source publication's FOR SHARE before reading reference counts.
  // Otherwise retirement can wait on UPDATE using counts read before publication.
  await tx.$queryRaw`SELECT "id" FROM "TravelPlace" WHERE "id"=${value.id} FOR UPDATE`;
  const current=await tx.travelPlace.findUnique({where:{id:value.id}});
  if((current?.version??0)!==value.expectedVersion)throw new Error('CONFLICT');
  if(current&&(current.kind!==value.kind||current.countryId!==value.countryId||current.parentId!==value.parentId||current.slug!==value.slug))throw new Error('IDENTITY_CONFLICT');
  const parent=value.parentId?await tx.travelPlace.findUnique({where:{id:value.parentId}}):null;
  const country=value.kind==='COUNTRY'?null:await tx.travelPlace.findUnique({where:{id:value.countryId}});
  validateHierarchy(value,parent as PlaceIdentity|null,country as PlaceIdentity|null);
  if(value.status==='ACTIVE'&&((parent&&parent.status!=='ACTIVE')||(country&&country.status!=='ACTIVE')))throw new Error('INVALID_HIERARCHY');
  if(value.status==='RETIRED'){
   const referenced=await tx.travelPlace.count({where:{parentId:value.id,status:'ACTIVE'}})+await tx.publishedDestinationPlace.count({where:{placeId:value.id}})+await tx.originPlaceBinding.count({where:{placeId:value.id}})+await tx.publishedStayPlace.count({where:{placeId:value.id}})+await tx.publishedSouvenirPlace.count({where:{placeId:value.id}})+await tx.publishedNarrativePlace.count({where:{placeId:value.id}})+await tx.publishedTourPlace.count({where:{placeId:value.id}});
   if(referenced)throw new Error('PLACE_IN_USE');
  }
  const {expectedVersion:_version,...data}=value;void _version;
  const row=current?await tx.travelPlace.update({where:{id:value.id},data:{...data,version:{increment:1}}}):await tx.travelPlace.create({data});
  await tx.auditEvent.create({data:{actorId:actor.id,action:'geography.place.saved',resourceId:row.id,metadata:{version:row.version}}});
  return {id:row.id,kind:row.kind as PlaceOption['kind'],countryId:row.countryId,label:[row.name,parent?.kind==='REGION'?parent.name:null,country?.name].filter(Boolean).join('، '),...(parent?.kind==='REGION'?{regionId:parent.id}:{})};
 });}
 async listCityOptions(actor:{id:string},filter:{q?:string;countryId?:string;regionId?:string}={}):Promise<PlaceOption[]>{
 return this.database.$transaction(async tx=>{
  await requireGeographyAdmin(tx,actor);
  const q=filter.q?.trim();if(q&&q.length>200)throw new Error('INVALID_QUERY');
  const rows=await tx.travelPlace.findMany({where:{kind:'CITY',status:'ACTIVE',...(filter.countryId?{countryId:filter.countryId}:{}),...(filter.regionId?{parentId:filter.regionId}:{}),...(q?{OR:[{name:{contains:q,mode:'insensitive'}},{aliases:{has:q}}]}:{})},include:{parent:true,country:true},orderBy:[{name:'asc'},{id:'asc'}],take:50});
  return rows.map(row=>({id:row.id,kind:'CITY',countryId:row.countryId,label:[row.name,row.parent?.kind==='REGION'?row.parent.name:null,row.country.name].filter(Boolean).join('، '),...(row.parent?.kind==='REGION'?{regionId:row.parent.id}:{})}));
 });}
 async bindLegacy(actor:{id:string},input:unknown):Promise<void>{const value=parseLegacyBinding(input);
 await this.database.$transaction(async tx=>{
  await requireGeographyAdmin(tx,actor);await tx.$executeRaw`SELECT pg_advisory_xact_lock(73120,1)`;
  const place=await tx.travelPlace.findUnique({where:{id:value.placeId}});if(!place||place.status!=='ACTIVE'||place.kind!==(value.originCityId?'CITY':'REGION'))throw new Error('INVALID_ORIGIN_BINDING');
  const current=await tx.originPlaceBinding.findFirst({where:value.originCityId?{originCityId:value.originCityId}:{originProvinceId:value.originProvinceId!}});
  if(current&&current.placeId!==value.placeId)throw new Error('IDENTITY_CONFLICT');
  if((current?.version??0)!==value.expectedVersion)throw new Error('CONFLICT');
  if(value.originCityId){const city=await tx.originCity.findUnique({where:{id:value.originCityId}});if(!city)throw new Error('INVALID_ORIGIN_BINDING');const parent=await tx.originPlaceBinding.findUnique({where:{originProvinceId:city.provinceId}});if(!parent)throw new Error('UNBOUND_PARENT');if(place.parentId!==parent.placeId)throw new Error('INVALID_ORIGIN_BINDING');}
  const data={placeId:value.placeId,originProvinceId:value.originProvinceId,originCityId:value.originCityId};
  const row=current?await tx.originPlaceBinding.update({where:{id:current.id},data:{version:{increment:1}}}):await tx.originPlaceBinding.create({data});
  await tx.auditEvent.create({data:{actorId:actor.id,action:'geography.origin.bound',resourceId:row.id,metadata:{...data,version:row.version}}});
 });}
}
