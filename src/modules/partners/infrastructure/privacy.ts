import type {Prisma,PrismaClient} from '@prisma/client';
import type {PrivatePartnerEvidenceStore} from './attachments';
import {refreshPartnerPublicSources} from './refresh';
type Tx=Prisma.TransactionClient;
async function installed(tx:Tx){const [r]=await tx.$queryRaw<{profiles:boolean;evidence:boolean;publication:boolean}[]>`SELECT to_regclass('"PartnerProfile"') IS NOT NULL AS profiles,to_regclass('"PartnerEvidence"') IS NOT NULL AS evidence,to_regclass('"PartnerPublicationEvent"') IS NOT NULL AS publication`;return r;}
/** Called within the existing owner-locked authenticated privacy transaction. */
export async function exportPartnerData(tx:Tx,userId:string){
 const schema=await installed(tx);if(!schema.profiles)return null;
 const profile=await tx.partnerProfile.findUnique({where:{ownerId:userId},select:{id:true,state:true,slug:true,version:true,createdAt:true,revisions:{select:{id:true,version:true,definition:true,createdAt:true}},submissions:{select:{id:true,kind:true,state:true,version:true,createdAt:true,revisions:{select:{id:true,revision:true,definition:true,createdAt:true}},events:{select:{version:true,action:true,state:true,reason:true,createdAt:true}}}}}});
 if(!profile)return null;
 const assessments=schema.evidence?await tx.$queryRaw<unknown[]>`SELECT r.id,r.kind,r.state,r.version,r.instructions,r."createdAt" FROM "PartnerAssessmentRequest" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" WHERE s."partnerId"=${profile.id} ORDER BY r."createdAt",r.id`:[];
 const documents=schema.evidence?await tx.$queryRaw<unknown[]>`SELECT e.id,e."submissionId",e.state,e.mime,e.size,e."createdAt" FROM "PartnerEvidence" e JOIN "PartnerSubmission" s ON s.id=e."submissionId" WHERE s."partnerId"=${profile.id} ORDER BY e."createdAt",e.id`:[];
 const publications=schema.publication?{
  listings:await tx.$queryRaw<unknown[]>`SELECT id,"listingId",version,channel,"publicSnapshot","createdAt" FROM "PartnerListingRevision" WHERE "partnerId"=${profile.id} ORDER BY "createdAt",id`,
  approvals:await tx.$queryRaw<unknown[]>`SELECT a."revisionId",a.reason,a."expiresAt",a."createdAt" FROM "PartnerListingApproval" a JOIN "PartnerListingRevision" r ON r.id=a."revisionId" WHERE r."partnerId"=${profile.id} ORDER BY a."createdAt",a."revisionId"`,
  events:await tx.$queryRaw<unknown[]>`SELECT e.action,e.version,e.reason,e."listingId",e."listingRevisionId",e."createdAt" FROM "PartnerPublicationEvent" e LEFT JOIN "PartnerListingRevision" r ON r.id=e."listingRevisionId" WHERE e."partnerId"=${profile.id} OR r."partnerId"=${profile.id} ORDER BY e."createdAt",e.id`,
 }:null;
 return {profile,assessments,documents,publications};
}
export async function redactPartnerData(tx:Tx,userId:string,requestId:string){
 const schema=await installed(tx);if(!schema.profiles)return;
 const user=await tx.user.findUniqueOrThrow({where:{id:userId}}),request=await tx.dataRequest.findFirst({where:{id:requestId,userId,kind:'DELETE',status:'PENDING'}});
 if(!user.deletedAt||!request)throw new Error('INVALID_PRIVACY_REDACTION');
 const [profile]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "PartnerProfile" WHERE "ownerId"=${userId} FOR UPDATE`;if(!profile)return;
 await tx.$queryRaw`SELECT id FROM "PartnerSubmission" WHERE "partnerId"=${profile.id} ORDER BY id FOR UPDATE`;
 await tx.$executeRaw`UPDATE "PartnerGoodsDefinition" SET definition='{"redacted":true}'::jsonb WHERE id IN (SELECT r."goodsId" FROM "PartnerSubmissionRevision" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" WHERE s."partnerId"=${profile.id})`;
 await tx.$executeRaw`UPDATE "PartnerServiceDefinition" SET definition='{"redacted":true}'::jsonb WHERE id IN (SELECT r."serviceId" FROM "PartnerSubmissionRevision" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" WHERE s."partnerId"=${profile.id})`;
 await tx.$executeRaw`UPDATE "PartnerSubmissionRevision" SET definition=jsonb_build_object('kind',kind,'redacted',true) WHERE "submissionId" IN (SELECT id FROM "PartnerSubmission" WHERE "partnerId"=${profile.id})`;
 await tx.$executeRaw`UPDATE "PartnerProfileRevision" SET definition='{"redacted":true}'::jsonb WHERE "partnerId"=${profile.id}`;
 await tx.$executeRaw`UPDATE "PartnerReviewEvent" SET reason=NULL WHERE "submissionId" IN (SELECT id FROM "PartnerSubmission" WHERE "partnerId"=${profile.id})`;
 await tx.$executeRaw`UPDATE "PartnerProfile" SET state='SUSPENDED',"publishedRevisionId"=NULL,version=LEAST(version+1,2147483646),"updatedAt"=CURRENT_TIMESTAMP WHERE id=${profile.id}`;
 if(schema.evidence){
  await tx.$executeRaw`UPDATE "PartnerEvidence" SET state='PURGE_PENDING' WHERE state<>'PURGED' AND "submissionId" IN (SELECT id FROM "PartnerSubmission" WHERE "partnerId"=${profile.id})`;
  await tx.$executeRaw`UPDATE "PartnerAssessmentRequest" SET instructions=NULL,"updatedAt"=CURRENT_TIMESTAMP WHERE "submissionId" IN (SELECT id FROM "PartnerSubmission" WHERE "partnerId"=${profile.id})`;
  await tx.$executeRaw`UPDATE "PartnerAssessmentEvent" SET reason=NULL WHERE "requestId" IN (SELECT r.id FROM "PartnerAssessmentRequest" r JOIN "PartnerSubmission" s ON s.id=r."submissionId" WHERE s."partnerId"=${profile.id})`;
 }
 if(schema.publication){
  await refreshPartnerPublicSources(tx,{partnerId:profile.id});
  await tx.$executeRaw`UPDATE "PartnerListingApproval" SET reason='[redacted]' WHERE "revisionId" IN (SELECT id FROM "PartnerListingRevision" WHERE "partnerId"=${profile.id})`;
  await tx.$executeRaw`UPDATE "PartnerPublicationEvent" SET reason=NULL WHERE "partnerId"=${profile.id} OR "listingRevisionId" IN (SELECT id FROM "PartnerListingRevision" WHERE "partnerId"=${profile.id})`;
 }
 await tx.auditEvent.create({data:{actorId:userId,resourceId:requestId,action:'privacy.partners.redacted',metadata:{profileId:profile.id,documents:'PURGE_PENDING',financialHistory:'UNCHANGED'}}});
}
/** Internal bounded worker. Storage.remove MUST be idempotent; network is outside transactions. */
export async function purgePendingPartnerEvidence(client:PrismaClient,store:PrivatePartnerEvidenceStore,limit=24){
 if(!Number.isInteger(limit)||limit<1||limit>100)throw new Error('INVALID_LIMIT');
 if(process.env.NODE_ENV==='production'&&store.scope==='TEST_ONLY')throw new Error('PRIVATE_STORAGE_UNAVAILABLE');
 const rows=await client.$queryRaw<{id:string}[]>`SELECT id FROM "PartnerEvidence" WHERE state='PURGE_PENDING' ORDER BY "createdAt",id LIMIT ${limit}`;
 let purged=0;
 for(const row of rows){await store.remove(row.id);purged+=await client.$executeRaw`UPDATE "PartnerEvidence" SET state='PURGED' WHERE id=${row.id} AND state='PURGE_PENDING'`;}
 return {purged};
}
