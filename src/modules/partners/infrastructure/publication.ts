import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import type {PartnerActor,PartnerPermission} from '../domain/types';
import {assertPartnerPermission} from '../domain/authorization';
import {partnerId as idInput,expectedVersionInput,requestKeyInput,reviewReason} from '../domain/validation';
import {canonicalJSON,listingTargetInput,publicPartnerProfile} from '../domain/publication';
import {lockAndValidateTarget,stageTarget,publishManagedTarget,clearManagedTarget} from './targets';
import {refreshPartnerPublicSources} from './refresh';
export type ListingTarget={kind:'PRODUCT'|'TOUR'|'STAY';id:string;revisionId:string};
export type ListingResult={id:string;version:number;currentRevisionId:string;target:ListingTarget};
type Tx=Prisma.TransactionClient;
type Listing={id:string;kind:ListingTarget['kind'];productId:string|null;contentId:string|null;accommodationId:string|null;version:number;state:string;currentRevisionId:string;approvedRevisionId:string|null;publishedRevisionId:string|null};
type Revision={id:string;listingId:string;partnerId:string;profileRevisionId:string;productRevisionId:string|null;contentRevisionId:string|null;accommodationRevisionId:string|null};
const target=(l:Listing,r:Revision):ListingTarget=>({kind:l.kind,id:(l.productId??l.contentId??l.accommodationId)!,revisionId:(r.productRevisionId??r.contentRevisionId??r.accommodationRevisionId)!});
const digest=(x:unknown)=>createHash('sha256').update(canonicalJSON(x)).digest('hex');
const column=(kind:ListingTarget['kind'])=>Prisma.raw(kind==='PRODUCT'?'"productId"':kind==='TOUR'?'"contentId"':'"accommodationId"');
async function scope(tx:Tx,actor:PartnerActor,id:string,permission:PartnerPermission,eliUserId?:string,allowSuspendedReplay=false){
 idInput.parse(id);idInput.parse(actor.userId);
 const identity=await tx.partnerProfile.findUnique({where:{id},select:{ownerId:true}});
 for(const userId of [...new Set([actor.userId,identity?.ownerId??actor.userId])].sort())await tx.$queryRaw`SELECT id FROM users WHERE id=${userId} FOR NO KEY UPDATE`;
 const active=await tx.user.findUnique({where:{id:actor.userId},include:{roles:true}});assertPartnerPermission(active,permission,identity?.ownerId??'',eliUserId);
 if(!identity)throw new Error('NOT_FOUND');const owner=await tx.user.findUnique({where:{id:identity.ownerId}});if(!owner||owner.deletedAt)throw new Error('PARTNER_UNAVAILABLE');
 await tx.$queryRaw`SELECT id FROM "PartnerProfile" WHERE id=${id} FOR UPDATE`;
 const profile=await tx.partnerProfile.findUniqueOrThrow({where:{id}});if(profile.state==='ARCHIVED'||(profile.state==='SUSPENDED'&&!allowSuspendedReplay))throw new Error('PARTNER_UNAVAILABLE');return profile;
}
function parameters(version:number,key:string){expectedVersionInput.parse(version);requestKeyInput.parse(key);}
async function replay<T>(tx:Tx,actor:PartnerActor,key:string,hash:string):Promise<T|null>{
 const [row]=await tx.$queryRaw<{payloadHash:string;result:T}[]>`SELECT "payloadHash",result FROM "PartnerPublicationCommand" WHERE "actorId"=${actor.userId} AND "requestKey"=${key}`;
 if(!row)return null;if(row.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return row.result;
}
async function journal(tx:Tx,actor:PartnerActor,key:string,hash:string,result:unknown,resource:{partnerId?:string;listingId?:string}){
 await tx.$executeRaw`INSERT INTO "PartnerPublicationCommand" (id,"actorId","requestKey","payloadHash","partnerId","listingId",result) VALUES (${randomUUID()},${actor.userId},${key},${hash},${resource.partnerId??null},${resource.listingId??null},${JSON.stringify(result)}::jsonb)`;
}
async function event(tx:Tx,actor:PartnerActor,action:string,version:number,resource:{partnerId?:string;listingId?:string;profileRevisionId?:string;listingRevisionId?:string},reason?:string){
 await refreshPartnerPublicSources(tx,resource);
 await tx.$executeRaw`INSERT INTO "PartnerPublicationEvent" (id,"actorId",action,version,"partnerId","listingId","profileRevisionId","listingRevisionId",reason) VALUES (${randomUUID()},${actor.userId},${action},${version},${resource.partnerId??null},${resource.listingId??null},${resource.profileRevisionId??null},${resource.listingRevisionId??null},${reason??null})`;
 await tx.auditEvent.create({data:{actorId:actor.userId,resourceId:resource.partnerId??resource.listingId,action:'partners.publication.'+action.toLowerCase(),metadata:{version,...resource}}});
}
export class PartnerPublication {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date}={}){this.clock=options.clock??(()=>new Date());}
 async publishProfile(actor:PartnerActor,id:string,revisionId:string,version:number,key:string):Promise<{slug:string;version:number}>{
  parameters(version,key);idInput.parse(revisionId);const hash=digest(['profile.publish',id,revisionId,version]);
  return this.client.$transaction(async tx=>{
   const profile=await scope(tx,actor,id,'STAFF',this.options.eliUserId),prior=await replay<{slug:string;version:number}>(tx,actor,key,hash);if(prior)return prior;
   if(profile.version!==version)throw new Error('CONFLICT');
   const revision=await tx.partnerProfileRevision.findFirst({where:{partnerId:id},orderBy:{version:'desc'}});
   if(!revision||revision.id!==revisionId)throw new Error('STALE_APPROVAL');publicPartnerProfile.parse(revision.definition);
   const source=await tx.partnerSubmissionRevision.findUniqueOrThrow({where:{id:revision.approvedSubmissionRevisionId},include:{submission:true}});
   if(source.submission.state!=='APPROVED'||source.submission.approvedRevisionId!==source.id)throw new Error('STALE_APPROVAL');
   const slug=profile.slug??'partner-'+id.toLowerCase();
   const row=await tx.partnerProfile.update({where:{id},data:{state:'PUBLISHED',publishedRevisionId:revisionId,slug,version:{increment:1}}});
   const result={slug,version:row.version};await event(tx,actor,'PROFILE_PUBLISH',row.version,{partnerId:id,profileRevisionId:revisionId});await journal(tx,actor,key,hash,result,{partnerId:id});return result;
  });
 }
 async prepareListing(actor:PartnerActor,partnerId:string,input:ListingTarget,version:number,key:string):Promise<ListingResult>{
  parameters(version,key);const source=listingTargetInput.parse(input),hash=digest(['listing.prepare',partnerId,source,version]);
  return this.client.$transaction(async tx=>{
   await scope(tx,actor,partnerId,'STAFF',this.options.eliUserId);const prior=await replay<ListingResult>(tx,actor,key,hash);if(prior)return prior;
   const profileRevision=await tx.partnerProfileRevision.findFirst({where:{partnerId},orderBy:{version:'desc'}});if(!profileRevision)throw new Error('PARTNER_APPROVAL_REQUIRED');
   const validated=await lockAndValidateTarget(tx,source),profile=publicPartnerProfile.parse(profileRevision.definition);
   if(!profile.channels.some(c=>c===validated.channel))throw new Error('CHANNEL_NOT_APPROVED');
   let [listing]=await tx.$queryRaw<Listing[]>(Prisma.sql`SELECT * FROM "PartnerListing" WHERE ${column(source.kind)}=${source.id} FOR UPDATE`);
   if((listing?.version??0)!==version)throw new Error('CONFLICT');
   const candidate=await stageTarget(tx,actor.userId,validated),nextVersion=version+1;
   if(!listing){const id=randomUUID();[listing]=await tx.$queryRaw<Listing[]>(Prisma.sql`INSERT INTO "PartnerListing" (id,kind,${column(source.kind)},version) VALUES (${id},${source.kind},${source.id},${nextVersion}) RETURNING *`);}
   const revisionId=randomUUID();
   await tx.$executeRaw`INSERT INTO "PartnerListingRevision" (id,"listingId",version,"partnerId","profileRevisionId",channel,"sourceProductRevisionId","sourceContentRevisionId","sourceAccommodationRevisionId","productRevisionId","contentRevisionId","accommodationRevisionId","publicSnapshot","actorId") VALUES (${revisionId},${listing.id},${nextVersion},${partnerId},${profileRevision.id},${validated.channel},${source.kind==='PRODUCT'?source.revisionId:null},${source.kind==='TOUR'?source.revisionId:null},${source.kind==='STAY'?source.revisionId:null},${candidate.kind==='PRODUCT'?candidate.revisionId:null},${candidate.kind==='TOUR'?candidate.revisionId:null},${candidate.kind==='STAY'?candidate.revisionId:null},${JSON.stringify(validated.publicSnapshot)}::jsonb,${actor.userId})`;
   await tx.$executeRaw`UPDATE "PartnerListing" SET "currentRevisionId"=${revisionId},"approvedRevisionId"=NULL,state='DRAFT',version=${nextVersion},"updatedAt"=CURRENT_TIMESTAMP WHERE id=${listing.id}`;
   const result={id:listing.id,version:nextVersion,currentRevisionId:revisionId,target:candidate};await event(tx,actor,'PREPARE',nextVersion,{listingId:listing.id,listingRevisionId:revisionId});await journal(tx,actor,key,hash,result,{listingId:listing.id});return result;
  });
 }
 private async identity(id:string){
  idInput.parse(id);const [listing]=await this.client.$queryRaw<Listing[]>`SELECT * FROM "PartnerListing" WHERE id=${id}`;if(!listing?.currentRevisionId)throw new Error('NOT_FOUND');
  const [revision]=await this.client.$queryRaw<Revision[]>`SELECT * FROM "PartnerListingRevision" WHERE id=${listing.currentRevisionId}`;if(!revision)throw new Error('NOT_FOUND');return {listing,revision};
 }
 private async locked(tx:Tx,id:string,version:number,revisionId:string){
  const [l]=await tx.$queryRaw<Listing[]>`SELECT * FROM "PartnerListing" WHERE id=${id} FOR UPDATE`;
  if(!l||l.version!==version)throw new Error('CONFLICT');if(l.currentRevisionId!==revisionId)throw new Error('STALE_APPROVAL');return l;
 }
 async approveListingByEli(actor:PartnerActor,id:string,revisionId:string,version:number,reason:string,key:string,expiresAt:Date|null=null):Promise<ListingResult>{
  parameters(version,key);idInput.parse(revisionId);reason=reviewReason.parse(reason);
  if(expiresAt&&!Number.isFinite(+expiresAt))throw new Error('INVALID_APPROVAL_EXPIRY');
  const identity=await this.identity(id),hash=digest(['listing.approve',id,revisionId,version,reason,expiresAt?.toISOString()??null]);
  return this.client.$transaction(async tx=>{
   await scope(tx,actor,identity.revision.partnerId,'ELI',this.options.eliUserId);const prior=await replay<ListingResult>(tx,actor,key,hash);if(prior)return prior;
   if(expiresAt&&+expiresAt<=+this.clock())throw new Error('INVALID_APPROVAL_EXPIRY');
   if(identity.revision.id!==revisionId)throw new Error('STALE_APPROVAL');
   const t=target(identity.listing,identity.revision);await lockAndValidateTarget(tx,t);const l=await this.locked(tx,id,version,revisionId);if(l.state!=='DRAFT')throw new Error('INVALID_TRANSITION');
   await tx.$executeRaw`INSERT INTO "PartnerListingApproval" ("listingId","revisionId","actorId",reason,"expiresAt") VALUES (${id},${revisionId},${actor.userId},${reason},${expiresAt})`;
   await tx.$executeRaw`UPDATE "PartnerListing" SET "approvedRevisionId"=${revisionId},state='APPROVED',version=version+1,"updatedAt"=CURRENT_TIMESTAMP WHERE id=${id}`;
   const result={id,version:version+1,currentRevisionId:revisionId,target:t};await event(tx,actor,'APPROVE',result.version,{listingId:id,listingRevisionId:revisionId});await journal(tx,actor,key,hash,result,{listingId:id});return result;
  });
 }
 async publishApprovedListing(actor:PartnerActor,id:string,version:number,key:string):Promise<ListingResult>{
  parameters(version,key);const identity=await this.identity(id),hash=digest(['listing.publish',id,version]);
  return this.client.$transaction(async tx=>{
   const profile=await scope(tx,actor,identity.revision.partnerId,'STAFF',this.options.eliUserId),prior=await replay<ListingResult>(tx,actor,key,hash);if(prior)return prior;
   if(profile.state!=='PUBLISHED'||!profile.publishedRevisionId)throw new Error('PARTNER_UNAVAILABLE');
   const t=target(identity.listing,identity.revision),validated=await lockAndValidateTarget(tx,t),l=await this.locked(tx,id,version,identity.revision.id);
   if(l.state!=='APPROVED'||l.approvedRevisionId!==l.currentRevisionId)throw new Error('PARTNER_APPROVAL_REQUIRED');
   const [approval]=await tx.$queryRaw<{expiresAt:Date|null}[]>`SELECT a."expiresAt" FROM "PartnerListingApproval" a JOIN users u ON u.id=a."actorId" AND u."deletedAt" IS NULL WHERE a."revisionId"=${l.currentRevisionId}`;
   if(!approval)throw new Error('PARTNER_APPROVAL_REQUIRED');if(approval.expiresAt&&+approval.expiresAt<=+this.clock())throw new Error('APPROVAL_EXPIRED');
   await tx.$executeRaw`UPDATE "PartnerListing" SET "publishedRevisionId"=${l.currentRevisionId},"publishedAt"=CURRENT_TIMESTAMP,state='PUBLISHED',version=version+1,"updatedAt"=CURRENT_TIMESTAMP WHERE id=${id}`;
   await publishManagedTarget(tx,actor.userId,t,validated);
   const result={id,version:version+1,currentRevisionId:l.currentRevisionId,target:t};await event(tx,actor,'PUBLISH',result.version,{listingId:id,listingRevisionId:l.currentRevisionId});await journal(tx,actor,key,hash,result,{listingId:id});return result;
  });
 }
 async revokeListingApproval(actor:PartnerActor,id:string,version:number,reason:string,key:string):Promise<ListingResult>{
  parameters(version,key);reason=reviewReason.parse(reason);const identity=await this.identity(id),hash=digest(['listing.revoke',id,version,reason]);
  return this.client.$transaction(async tx=>{
   await scope(tx,actor,identity.revision.partnerId,'STAFF',this.options.eliUserId);const prior=await replay<ListingResult>(tx,actor,key,hash);if(prior)return prior;
   const t=target(identity.listing,identity.revision),table=Prisma.raw(t.kind==='PRODUCT'?'"Product"':t.kind==='TOUR'?'"Content"':'"Accommodation"');await tx.$queryRaw(Prisma.sql`SELECT id FROM ${table} WHERE id=${t.id} FOR UPDATE`);
   const l=await this.locked(tx,id,version,identity.revision.id);
   await tx.$executeRaw`UPDATE "PartnerListing" SET "approvedRevisionId"=NULL,"publishedRevisionId"=NULL,"publishedAt"=NULL,state='DRAFT',version=version+1,"updatedAt"=CURRENT_TIMESTAMP WHERE id=${id}`;
   await clearManagedTarget(tx,t);
   const result={id,version:version+1,currentRevisionId:l.currentRevisionId,target:t};await event(tx,actor,'REVOKE',result.version,{listingId:id,listingRevisionId:l.currentRevisionId},reason);await journal(tx,actor,key,hash,result,{listingId:id});return result;
  });
 }
 async suspendPartner(actor:PartnerActor,id:string,version:number,reason:string,key:string):Promise<{version:number}>{
  parameters(version,key);reason=reviewReason.parse(reason);const hash=digest(['profile.suspend',id,version,reason]);
  return this.client.$transaction(async tx=>{
   const profile=await scope(tx,actor,id,'STAFF',this.options.eliUserId,true),prior=await replay<{version:number}>(tx,actor,key,hash);if(prior)return prior;if(profile.state==='SUSPENDED')throw new Error('PARTNER_UNAVAILABLE');if(profile.version!==version)throw new Error('CONFLICT');
   await tx.partnerProfile.update({where:{id},data:{state:'SUSPENDED',version:{increment:1}}});const result={version:version+1};
   await event(tx,actor,'SUSPEND',result.version,{partnerId:id},reason);await journal(tx,actor,key,hash,result,{partnerId:id});return result;
  });
 }
}
