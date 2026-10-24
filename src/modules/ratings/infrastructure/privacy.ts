import type {Prisma} from '@prisma/client';

/** Caller must hold the user's privacy lock and run inside the account deletion transaction. */
export async function redactRatingText(tx:Prisma.TransactionClient,userId:string,requestId:string){
 const user=await tx.user.findUniqueOrThrow({where:{id:userId}});
 const request=await tx.dataRequest.findFirst({where:{id:requestId,userId,kind:'DELETE',status:'PENDING'}});
 if(!user.deletedAt||!request)throw new Error('INVALID_PRIVACY_REDACTION');
 await tx.$queryRaw`SELECT id FROM "ProductRating" WHERE "userId"=${userId} ORDER BY id FOR UPDATE`;
 const revisions=await tx.productRatingRevision.updateMany({where:{rating:{userId},body:{not:null}},data:{body:null}});
 const ratings=await tx.productRating.updateMany({where:{userId},data:{body:null,visibility:'HIDDEN'}});
 await tx.auditEvent.create({data:{actorId:userId,action:'privacy.reviews.redacted',resourceId:requestId,metadata:{policy:'RRR-DEC-012',ratings:ratings.count,revisions:revisions.count}}});
}

/** Own data only. The existing export transaction holds the owner lock. */
export function exportRatingData(tx:Prisma.TransactionClient,userId:string){
 return tx.productRating.findMany({where:{userId},orderBy:[{createdAt:'asc'},{id:'asc'}],select:{
  id:true,productId:true,qualifyingOrderId:true,score:true,body:true,visibility:true,version:true,createdAt:true,updatedAt:true,
  revisions:{orderBy:{version:'asc'},select:{version:true,score:true,body:true,visibility:true,kind:true,sourceUpdatedAt:true,recordedAt:true}},
 }});
}
