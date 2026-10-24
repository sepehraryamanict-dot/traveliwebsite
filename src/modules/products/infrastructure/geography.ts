import {z} from 'zod';
import type {PrismaClient,Prisma} from '@prisma/client';
import {originId,type SouvenirDiscoveryInput,type SouvenirDiscoverySnapshot} from '../domain/souvenir-discovery';
const provinceSchema=z.object({id:originId,name:z.string().trim().min(1).max(180),sourceReference:z.string().trim().min(1).max(500),expectedVersion:z.number().int().min(0).optional()}).strict();
async function admin(tx:Prisma.TransactionClient,actor:{id:string}){
 const user=await tx.user.findUnique({where:{id:actor.id},include:{roles:true}});if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');if(!user.roles.some(r=>r.role==='Admin'||r.role==='Super Admin'))throw new Error('FORBIDDEN');
}
export async function resolveOrigin(tx:Prisma.TransactionClient,input:SouvenirDiscoveryInput):Promise<SouvenirDiscoverySnapshot>{
 const result:SouvenirDiscoverySnapshot={...input};
 if(input.provinceId){await tx.$queryRaw`SELECT "id" FROM "OriginProvince" WHERE "id"=${input.provinceId} FOR SHARE`;const row=await tx.originProvince.findUnique({where:{id:input.provinceId}});if(!row)throw new Error('INVALID_ORIGIN');result.provinceName=row.name;}
 if(input.cityId){await tx.$queryRaw`SELECT "id" FROM "OriginCity" WHERE "id"=${input.cityId} FOR SHARE`;const row=await tx.originCity.findUnique({where:{id:input.cityId}});if(!row||row.provinceId!==input.provinceId)throw new Error('INVALID_ORIGIN');result.cityName=row.name;}
 return result;
}
export class OriginRegistryService {
 constructor(private db:PrismaClient){}
 async list(actor:{id:string}){return this.db.$transaction(async tx=>{await admin(tx,actor);return {provinces:await tx.originProvince.findMany({orderBy:{name:'asc'}}),cities:await tx.originCity.findMany({orderBy:{name:'asc'}})};});}
 async saveProvince(actor:{id:string},input:unknown){return this.save(actor,provinceSchema.parse(input),'province');}
 async saveCity(actor:{id:string},input:unknown){return this.save(actor,provinceSchema.extend({provinceId:originId}).parse(input),'city');}
 private async save(actor:{id:string},input:z.infer<typeof provinceSchema>&{provinceId?:string},kind:'province'|'city'){
  return this.db.$transaction(async tx=>{
   await admin(tx,actor);await tx.$executeRaw`SELECT pg_advisory_xact_lock(73119,2)`;
   const current=kind==='province'?await tx.originProvince.findUnique({where:{id:input.id}}):await tx.originCity.findUnique({where:{id:input.id}});
   if(current&&'provinceId' in current&&current.provinceId!==input.provinceId)throw new Error('ORIGIN_IDENTITY_CONFLICT');
   if(current&&current.name===input.name&&current.sourceReference===input.sourceReference)return current;
   if(current&&current.version!==(input.expectedVersion??0))throw new Error('CONFLICT');
   if(!current&&(input.expectedVersion??0)!==0)throw new Error('CONFLICT');
   const fields={name:input.name,sourceReference:input.sourceReference};
   const row=kind==='province'?await tx.originProvince.upsert({where:{id:input.id},create:{id:input.id,...fields},update:{...fields,version:{increment:1}}}):await tx.originCity.upsert({where:{id:input.id},create:{id:input.id,provinceId:input.provinceId!,...fields},update:{...fields,version:{increment:1}}});
   await tx.auditEvent.create({data:{actorId:actor.id,resourceId:input.id,action:`origin.${kind}.saved`,metadata:{version:row.version}}});return row;
  });
 }
}
