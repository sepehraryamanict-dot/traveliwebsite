import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {assertEli,editorialId,evaluationInput,mediaInput,claimInput,profileInput,scoreEvaluation,type EditorialKind,type EvaluationInput,type MediaInput,type ClaimInput,type ProfileInput} from '../domain/editorial';
import {projectPublishedProduct} from '../../products/infrastructure/published';
import {readEditorialProducts} from './editorial-public';

type Tx=Prisma.TransactionClient;
export type StoredEditorial=
 |{kind:'EVALUATION';input:EvaluationInput;profile:{revisionId:string;profileId:string;version:number;definition:ProfileInput};result:ReturnType<typeof scoreEvaluation>}
 |{kind:'MEDIA';input:MediaInput}|{kind:'CLAIM';input:ClaimInput};
const json=(value:unknown)=>value as Prisma.InputJsonValue;
const versionInput=z.number().int().min(0).max(2147483646);
export async function editorialActor(tx:Tx,id:string,eliUserId?:string){
 editorialId.parse(id);await tx.$queryRaw`SELECT id FROM users WHERE id=${id} FOR NO KEY UPDATE`;
 const actor=await tx.user.findUnique({where:{id},include:{roles:true}});
 if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
 if(id!==eliUserId&&!actor.roles.some(r=>['Admin','Super Admin'].includes(r.role)))throw new Error('FORBIDDEN');
 return actor;
}
async function target(tx:Tx,id:string){
 await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${id} FOR SHARE`;
 const row=await tx.product.findUnique({where:{id},include:{publishedRevision:true}}),p=row&&projectPublishedProduct(row);
 if(!p||row!.state==='Archived'||!['TRAVEL_SHOP','SOUVENIR_SHOP'].includes(p.storefront)||(process.env.NODE_ENV==='production'&&p.seedOnly))throw new Error('UNAVAILABLE');
 return p;
}
async function category(tx:Tx,id:string){
 await tx.$queryRaw`SELECT id FROM "ProductCategory" WHERE id=${id} FOR SHARE`;
 const c=await tx.productCategory.findUnique({where:{id}});
 if(!c||!['TRAVEL_SHOP','SOUVENIR_SHOP'].includes(c.storefront))throw new Error('INVALID_CATEGORY');
 return c;
}
export class EditorialRepository{
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date}={}){this.clock=options.clock??(()=>new Date());}
 async authorize(actorId:string){return this.client.$transaction(tx=>editorialActor(tx,actorId,this.options.eliUserId));}
 private async audit(tx:Tx,actorId:string,id:string,action:string,version:number){await tx.auditEvent.create({data:{actorId,resourceId:id,action:'editorial.'+action,metadata:{version}}});}
 async saveProfile(actorId:string,id:string|null,expectedVersion:number,input:unknown){
  const definition=profileInput.parse(input);versionInput.parse(expectedVersion);if(id)editorialId.parse(id);
  return this.client.$transaction(async tx=>{
   await editorialActor(tx,actorId,this.options.eliUserId);await category(tx,definition.categoryId);
   if(id)await tx.$queryRaw`SELECT id FROM "EvaluationProfile" WHERE id=${id} FOR UPDATE`;
   const current=id?await tx.evaluationProfile.findUnique({where:{id}}):null;
   if(id&&!current)throw new Error('NOT_FOUND');
   if((current?.version??0)!==expectedVersion)throw new Error('CONFLICT');
   if(current&&current.categoryId!==definition.categoryId)throw new Error('IMMUTABLE_TARGET');
   const row=current?await tx.evaluationProfile.update({where:{id:current.id},data:{definition:json(definition),version:{increment:1}}}):await tx.evaluationProfile.create({data:{categoryId:definition.categoryId,definition:json(definition),createdById:actorId}});
   await tx.evaluationProfileRevision.create({data:{profileId:row.id,version:row.version,definition:json(definition),state:'SAVED',actorId}});
   await this.audit(tx,actorId,row.id,'profile.saved',row.version);return row;
  });
 }
 async publishProfile(actorId:string,id:string,expectedVersion:number){
  editorialId.parse(id);versionInput.parse(expectedVersion);
  return this.client.$transaction(async tx=>{
   await editorialActor(tx,actorId,this.options.eliUserId);
   const identity=await tx.evaluationProfile.findUnique({where:{id}});if(!identity)throw new Error('NOT_FOUND');
   await category(tx,identity.categoryId);await tx.$queryRaw`SELECT id FROM "EvaluationProfile" WHERE id=${id} FOR UPDATE`;
   const row=await tx.evaluationProfile.findUniqueOrThrow({where:{id}});if(row.version!==expectedVersion)throw new Error('CONFLICT');
   const definition=profileInput.parse(row.definition),version=row.version+1;
   const rev=await tx.evaluationProfileRevision.create({data:{profileId:id,version,definition:json(definition),state:'PUBLISHED',actorId}});
   const updated=await tx.evaluationProfile.update({where:{id},data:{version,publishedRevisionId:rev.id}});
   await this.audit(tx,actorId,id,'profile.published',version);return updated;
  });
 }
 private async normalize(tx:Tx,productId:string,kind:EditorialKind,input:unknown):Promise<StoredEditorial>{
  const p=await target(tx,productId);
  if(kind==='MEDIA')return {kind,input:mediaInput.parse(input)};
  if(kind==='CLAIM'){
   const data=claimInput.parse(input);
   if(data.evaluationRevisionId){const r=await tx.productEditorialRevision.findUnique({where:{id:data.evaluationRevisionId},include:{record:true}});
    if(!r||r.state!=='PUBLISHED'||r.record.kind!=='EVALUATION'||r.record.productId!==productId||r.record.publishedRevisionId!==r.id)throw new Error('INVALID_EVALUATION');
    await tx.$queryRaw`SELECT id FROM "ProductEditorial" WHERE id=${r.recordId} FOR SHARE`;
    const current=await tx.productEditorial.findUnique({where:{id:r.recordId},select:{publishedRevisionId:true}});
    if(current?.publishedRevisionId!==r.id)throw new Error('INVALID_EVALUATION');
   }
   return {kind,input:data};
  }
  const data=evaluationInput.parse(input),rev=await tx.evaluationProfileRevision.findUnique({where:{id:data.profileRevisionId},include:{profile:true}});
  if(!rev||rev.state!=='PUBLISHED'||rev.profile.categoryId!==p.categoryId)throw new Error('INVALID_PROFILE');
  await tx.$queryRaw`SELECT id FROM "EvaluationProfile" WHERE id=${rev.profileId} FOR SHARE`;
  const definition=profileInput.parse(rev.definition);
  return {kind:'EVALUATION',input:data,profile:{revisionId:rev.id,profileId:rev.profileId,version:rev.version,definition},result:scoreEvaluation(definition,data.scores)};
 }
 private links(definition:StoredEditorial){return {profileRevisionId:definition.kind==='EVALUATION'?definition.input.profileRevisionId:null,evaluationRevisionId:definition.kind==='CLAIM'?definition.input.evaluationRevisionId??null:null};}
 async saveRecord(actorId:string,id:string|null,expectedVersion:number,command:{productId:string;kind:EditorialKind;definition:unknown}){
  editorialId.parse(command.productId);if(id)editorialId.parse(id);versionInput.parse(expectedVersion);z.enum(['EVALUATION','MEDIA','CLAIM']).parse(command.kind);
  return this.client.$transaction(async tx=>{
   await editorialActor(tx,actorId,this.options.eliUserId);
   const definition=await this.normalize(tx,command.productId,command.kind,command.definition);
   if(id)await tx.$queryRaw`SELECT id FROM "ProductEditorial" WHERE id=${id} FOR UPDATE`;
   const old=id?await tx.productEditorial.findUnique({where:{id}}):null;
   if(id&&!old)throw new Error('NOT_FOUND');if((old?.version??0)!==expectedVersion)throw new Error('CONFLICT');
   if(old&&(old.productId!==command.productId||old.kind!==command.kind))throw new Error('IMMUTABLE_TARGET');
   const row=old?await tx.productEditorial.update({where:{id:old.id},data:{definition:json(definition),version:{increment:1}}}):await tx.productEditorial.create({data:{productId:command.productId,kind:command.kind,definition:json(definition),createdById:actorId}});
   await tx.productEditorialRevision.create({data:{recordId:row.id,version:row.version,definition:json(definition),state:'SAVED',actorId,...this.links(definition)}});
   await this.audit(tx,actorId,row.id,'saved',row.version);return row;
  });
 }
 private validatePublication(definition:StoredEditorial){
  const today=this.clock().toISOString().slice(0,10);
  if(definition.kind==='EVALUATION'){
   if(!definition.result.publishable||!definition.input.privateEvidence.trim())throw new Error('INCOMPLETE_EVALUATION');
   if(definition.input.reviewedDate>today)throw new Error('FUTURE_DATE');
  }else if(definition.kind==='MEDIA'){if(definition.input.publishedDate>today)throw new Error('FUTURE_DATE');}
  else if(definition.input.issuedDate>today||definition.input.reviewDate<=today||definition.input.expiryDate<=today)throw new Error('INVALID_CLAIM_DATE');
 }
 private async transition(actorId:string,id:string,expectedVersion:number,publish:boolean){
  editorialId.parse(id);versionInput.parse(expectedVersion);
  return this.client.$transaction(async tx=>{
   await editorialActor(tx,actorId,this.options.eliUserId);
   const identity=await tx.productEditorial.findUnique({where:{id}});if(!identity)throw new Error('NOT_FOUND');
   if(publish&&identity.kind!=='MEDIA')assertEli(actorId,this.options.eliUserId);
   const stored=identity.definition as unknown as StoredEditorial;
   // Lock dependency before own record; a concurrent draft save is rejected by CAS below.
   const definition=publish?await this.normalize(tx,identity.productId,stored.kind,stored.input):stored;
   // Withdrawal must remain possible even when the product is no longer public.
   if(!publish)await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${identity.productId} FOR SHARE`;
   await tx.$queryRaw`SELECT id FROM "ProductEditorial" WHERE id=${id} FOR UPDATE`;
   const row=await tx.productEditorial.findUniqueOrThrow({where:{id}});if(row.version!==expectedVersion||row.version!==identity.version)throw new Error('CONFLICT');
   if(publish){this.validatePublication(definition);
    if(definition.kind==='CLAIM'&&definition.input.type.startsWith('ELI_')){
     const r=await tx.productEditorialRevision.findUniqueOrThrow({where:{id:definition.input.evaluationRevisionId}}),e=r.definition as unknown as StoredEditorial;
     if(e.kind!=='EVALUATION'||!scoreEvaluation(e.profile.definition,e.input.scores).badgeEligible)throw new Error('CRITICAL_GATE');
    }
   }
   const version=row.version+1,rev=await tx.productEditorialRevision.create({data:{recordId:id,version,definition:json(definition),state:publish?'PUBLISHED':'ARCHIVED',actorId,...this.links(definition)}});
   const updated=await tx.productEditorial.update({where:{id},data:{version,publishedRevisionId:publish?rev.id:null}});
   await this.audit(tx,actorId,id,publish?'published':'archived',version);return updated;
  });
 }
 publishRecord(actorId:string,id:string,version:number){return this.transition(actorId,id,version,true);}
 archiveRecord(actorId:string,id:string,version:number){return this.transition(actorId,id,version,false);}
 async adminRead(actorId:string,id:string){return this.client.$transaction(async tx=>{await editorialActor(tx,actorId,this.options.eliUserId);const row=await tx.productEditorial.findUniqueOrThrow({where:{id},include:{revisions:{orderBy:{version:'desc'},take:30}}});return {...row,definition:(row.definition as unknown as StoredEditorial).input};});}
 async adminList(actorId:string){return this.client.$transaction(async tx=>{await editorialActor(tx,actorId,this.options.eliUserId);return tx.productEditorial.findMany({orderBy:{updatedAt:'desc'},take:100,select:{id:true,kind:true,productId:true,version:true,publishedRevisionId:true}});});}
 async adminProfiles(actorId:string){return this.client.$transaction(async tx=>{await editorialActor(tx,actorId,this.options.eliUserId);return tx.evaluationProfile.findMany({orderBy:{updatedAt:'desc'},take:100});});}
 async adminProfile(actorId:string,id:string){return this.client.$transaction(async tx=>{await editorialActor(tx,actorId,this.options.eliUserId);return tx.evaluationProfile.findUniqueOrThrow({where:{id},include:{revisions:{orderBy:{version:'desc'},take:30}}});});}
 async publicProfiles(){
  const rows=await this.client.evaluationProfile.findMany({where:{publishedRevisionId:{not:null},category:{storefront:{in:['TRAVEL_SHOP','SOUVENIR_SHOP']}}},include:{publishedRevision:true},take:200,orderBy:{id:'asc'}});
  return rows.flatMap(row=>{const r=row.publishedRevision,p=r&&profileInput.safeParse(r.definition);return r&&p&&p.success?[{id:r.id,profileId:row.id,version:r.version,definition:p.data}]:[];});
 }
 publicProducts(ids:string[]){return readEditorialProducts(this.client,ids,this.clock(),this.options.eliUserId);}
}
