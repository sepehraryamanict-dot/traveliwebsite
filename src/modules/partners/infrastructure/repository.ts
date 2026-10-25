import {createHash} from 'node:crypto';
import {Prisma,type PrismaClient} from '@prisma/client';
import {assertPartnerPermission} from '../domain/authorization';
import {applicationInput,applicationPage,expectedVersionInput,partnerId,requestKeyInput,reviewReason,type ApplicationInput} from '../domain/validation';
import {transitionSubmission} from '../domain/workflow';
import type {ApplicationResult,PartnerActor,PartnerPermission,SubmissionAction,SubmissionState} from '../domain/types';

type Tx=Prisma.TransactionClient;
const json=(value:unknown)=>value as Prisma.InputJsonValue;
function canonical(value:unknown):string {
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';
}
const hash=(value:unknown)=>createHash('sha256').update(canonical(value)).digest('hex');
type Command={id:string|null;expectedVersion:number;action:SubmissionAction;input?:ApplicationInput;reason?:string;requestKey:string;permission:PartnerPermission};

export class PartnerRepository {
 constructor(private client:PrismaClient,private options:{eliUserId?:string}={}){}
 /** Server-only composition point; callers cannot supply roles or an unlocked actor. */
 withApplication<T>(actor:PartnerActor,id:string,permission:PartnerPermission,work:(tx:Tx,scope:Awaited<ReturnType<PartnerRepository['scope']>>)=>Promise<T>){
  return this.client.$transaction(async tx=>work(tx,await this.scope(tx,actor,id,permission)));
 }
 private async scope(tx:Tx,actor:PartnerActor,id:string|null,permission:PartnerPermission){
  partnerId.parse(actor.userId);if(id)partnerId.parse(id);
  const identity=id?await tx.partnerSubmission.findUnique({where:{id},select:{partnerId:true,partner:{select:{ownerId:true}}}}):null;
  // Account locks precede profile/submission locks, always in ID order.
  for(const userId of [...new Set([actor.userId,identity?.partner.ownerId??actor.userId])].sort())await tx.$queryRaw`SELECT id FROM users WHERE id=${userId} FOR NO KEY UPDATE`;
  const currentActor=await tx.user.findUnique({where:{id:actor.userId},include:{roles:true}});
  assertPartnerPermission(currentActor,permission,identity?.partner.ownerId??actor.userId,this.options.eliUserId);
  if(id&&!identity)throw new Error('NOT_FOUND');
  const ownerId=identity?.partner.ownerId??actor.userId;
  const owner=ownerId===actor.userId?currentActor:await tx.user.findUnique({where:{id:ownerId}});
  if(!owner||owner.deletedAt)throw new Error('UNAVAILABLE');
  const profile=await tx.partnerProfile.findUnique({where:{ownerId}});
  if(profile)await tx.$queryRaw`SELECT id FROM "PartnerProfile" WHERE id=${profile.id} FOR UPDATE`;
  if(id)await tx.$queryRaw`SELECT id FROM "PartnerSubmission" WHERE id=${id} FOR UPDATE`;
  const submission=id?await tx.partnerSubmission.findUniqueOrThrow({where:{id},include:{currentRevision:true}}):null;
  return {profile:profile?await tx.partnerProfile.findUniqueOrThrow({where:{id:profile.id}}):null,submission};
 }
 private async command(actor:PartnerActor,command:Command):Promise<ApplicationResult>{
  expectedVersionInput.parse(command.expectedVersion);requestKeyInput.parse(command.requestKey);
  if(command.reason!==undefined)reviewReason.parse(command.reason);
  const digest=hash({id:command.id,version:command.expectedVersion,action:command.action,input:command.input??null,reason:command.reason??null});
  return this.client.$transaction(async tx=>{
   const {profile,submission}=await this.scope(tx,actor,command.id,command.permission);
   if(profile&&['SUSPENDED','ARCHIVED'].includes(profile.state))throw new Error('PARTNER_UNAVAILABLE');
   const existing=await tx.partnerCommand.findUnique({where:{actorId_requestKey:{actorId:actor.userId,requestKey:command.requestKey}}});
   if(existing){if(existing.payloadHash!==digest)throw new Error('IDEMPOTENCY_CONFLICT');return existing.result as unknown as ApplicationResult;}
   if((submission?.version??0)!==command.expectedVersion)throw new Error('CONFLICT');
   const next=transitionSubmission((submission?.state??'DRAFT') as SubmissionState,command.action);
   const partner=profile??await tx.partnerProfile.create({data:{ownerId:actor.userId}});
   let row=submission;
   if(command.action==='SAVE'){
    const input=command.input!;
    if(row&&row.kind!==input.kind)throw new Error('IMMUTABLE_KIND');
    row=row??await tx.partnerSubmission.create({data:{partnerId:partner.id,kind:input.kind},include:{currentRevision:true}});
    const previous=await tx.partnerSubmissionRevision.findFirst({where:{submissionId:row.id},orderBy:{revision:'desc'},select:{revision:true}});
    const typed=input.kind==='GOODS'?{goodsId:(await tx.partnerGoodsDefinition.create({data:{definition:json(input.goods)}})).id}:{serviceId:(await tx.partnerServiceDefinition.create({data:{definition:json(input.service)}})).id};
    const revision=await tx.partnerSubmissionRevision.create({data:{submissionId:row.id,revision:(previous?.revision??0)+1,kind:input.kind,definition:json(input),actorId:actor.userId,...typed}});
    row=await tx.partnerSubmission.update({where:{id:row.id},data:{version:command.expectedVersion+1,state:next,currentRevisionId:revision.id},include:{currentRevision:true}});
   }else{
    if(!row?.currentRevisionId)throw new Error('NOT_FOUND');
    row=await tx.partnerSubmission.update({where:{id:row.id},data:{version:{increment:1},state:next,...(command.action==='APPROVE'?{approvedRevisionId:row.currentRevisionId}:{})},include:{currentRevision:true}});
    if(command.action==='APPROVE'){
     const input=applicationInput.parse(row.currentRevision!.definition);
     for(const channel of input.channels)await tx.partnerChannel.upsert({where:{partnerId_channel:{partnerId:partner.id,channel}},update:{},create:{partnerId:partner.id,channel}});
     const channels=(await tx.partnerChannel.findMany({where:{partnerId:partner.id},orderBy:{channel:'asc'}})).map(r=>r.channel);
     const approved=await tx.partnerProfile.update({where:{id:partner.id},data:{version:{increment:1},...(partner.state==='DRAFT'?{state:'APPROVED'}:{})}});
     // Allowlist: never private contact, names, proposed terms, evidence or street address.
     await tx.partnerProfileRevision.create({data:{partnerId:partner.id,version:approved.version,approvedSubmissionRevisionId:row.currentRevisionId!,actorId:actor.userId,definition:json({businessName:input.businessName,description:input.description,country:input.country,province:input.province,city:input.city,links:input.links,channels})}});
    }
   }
   const result:ApplicationResult={id:row.id,partnerId:row.partnerId,state:row.state as SubmissionState,version:row.version,currentRevisionId:row.currentRevisionId!};
   await tx.partnerReviewEvent.create({data:{submissionId:row.id,revisionId:result.currentRevisionId,version:row.version,action:command.action,state:next,reason:command.reason,actorId:actor.userId}});
   await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:row.id,action:'partners.application.'+command.action.toLowerCase(),metadata:{version:row.version,action:command.action}}});
   await tx.partnerCommand.create({data:{actorId:actor.userId,requestKey:command.requestKey,payloadHash:digest,submissionId:row.id,result:json(result)}});
   return result;
  });
 }
 saveApplication(actor:PartnerActor,id:string|null,expectedVersion:number,input:unknown,requestKey:string){return this.command(actor,{id,expectedVersion,input:applicationInput.parse(input),action:'SAVE',requestKey,permission:'OWNER'});}
 submitApplication(actor:PartnerActor,id:string,expectedVersion:number,requestKey:string){return this.command(actor,{id,expectedVersion,action:'SUBMIT',requestKey,permission:'OWNER'});}
 startReview(actor:PartnerActor,id:string,expectedVersion:number,reason:string,requestKey:string){return this.command(actor,{id,expectedVersion,action:'START_REVIEW',reason:reviewReason.parse(reason),requestKey,permission:'STAFF'});}
 requestChanges(actor:PartnerActor,id:string,expectedVersion:number,reason:string,requestKey:string){return this.command(actor,{id,expectedVersion,action:'REQUEST_CHANGES',reason:reviewReason.parse(reason),requestKey,permission:'STAFF'});}
 markReadyForEli(actor:PartnerActor,id:string,expectedVersion:number,reason:string,requestKey:string){return this.command(actor,{id,expectedVersion,action:'READY_FOR_ELI',reason:reviewReason.parse(reason),requestKey,permission:'STAFF'});}
 decideApplicationByEli(actor:PartnerActor,id:string,expectedVersion:number,decision:'APPROVE'|'REJECT',reason:string,requestKey:string){
  if(!['APPROVE','REJECT'].includes(decision))throw new Error('INVALID_DECISION');
  return this.command(actor,{id,expectedVersion,action:decision,reason:reviewReason.parse(reason),requestKey,permission:'ELI'});
 }
 withdrawApplication(actor:PartnerActor,id:string,expectedVersion:number,requestKey:string){return this.command(actor,{id,expectedVersion,action:'WITHDRAW',requestKey,permission:'OWNER'});}
 async readOwnApplication(actor:PartnerActor,id:string){
  return this.client.$transaction(async tx=>{
   const {submission}=await this.scope(tx,actor,id,'OWNER');
   const revisions=await tx.partnerSubmissionRevision.findMany({where:{submissionId:id},orderBy:{revision:'desc'},take:24});
   const events=await tx.partnerReviewEvent.findMany({where:{submissionId:id},orderBy:{version:'desc'},take:100});
   return {application:submission!,revision:submission!.currentRevision!,revisions,events};
  });
 }
 async listOwnApplications(actor:PartnerActor,query:unknown={}){
  const {page,limit}=applicationPage.parse(query);
  return this.client.$transaction(async tx=>{
   await this.scope(tx,actor,null,'OWNER');
   const where={partner:{ownerId:actor.userId}};
   const items=await tx.partnerSubmission.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],take:limit,skip:(page-1)*limit,select:{id:true,partnerId:true,kind:true,state:true,version:true,currentRevisionId:true,createdAt:true,updatedAt:true}});
   return {items,total:await tx.partnerSubmission.count({where}),page,limit};
  });
 }
}
