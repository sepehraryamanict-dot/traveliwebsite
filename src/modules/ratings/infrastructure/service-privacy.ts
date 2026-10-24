import type {Prisma} from '@prisma/client';
/** Same owner lock and transaction as the existing privacy DELETE flow. */
export async function redactServiceReviewText(tx:Prisma.TransactionClient,userId:string,requestId:string){
 const user=await tx.user.findUniqueOrThrow({where:{id:userId}});
 const request=await tx.dataRequest.findFirst({where:{id:requestId,userId,kind:'DELETE',status:'PENDING'}});
 if(!user.deletedAt||!request)throw new Error('INVALID_PRIVACY_REDACTION');
 await tx.$queryRaw`SELECT id FROM "ServiceReview" WHERE "userId"=${userId} ORDER BY id FOR UPDATE`;
 const revisions=await tx.serviceReviewRevision.updateMany({where:{review:{userId},body:{not:null}},data:{body:null}});
 const reviews=await tx.serviceReview.updateMany({where:{userId},data:{body:null,visibility:'HIDDEN'}});
 await tx.auditEvent.create({data:{actorId:userId,action:'privacy.service-reviews.redacted',resourceId:requestId,metadata:{policy:'RRR-DEC-012/015',reviews:reviews.count,revisions:revisions.count}}});
}
export function exportServiceReviewData(tx:Prisma.TransactionClient,userId:string){
 return tx.serviceReview.findMany({where:{userId},orderBy:[{createdAt:'asc'},{id:'asc'}],select:{
  id:true,accommodationId:true,contentId:true,narrativeId:true,score:true,body:true,visibility:true,version:true,createdAt:true,updatedAt:true,
  revisions:{orderBy:{version:'asc'},select:{version:true,score:true,body:true,visibility:true,kind:true,sourceUpdatedAt:true,recordedAt:true}},
 }});
}
