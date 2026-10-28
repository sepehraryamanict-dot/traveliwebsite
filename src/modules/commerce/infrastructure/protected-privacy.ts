import type {Prisma} from '@prisma/client';
/** Private export called only in the owner-locked privacy request transaction.
 * Original payment references, other customers and bank destinations are excluded.
 * Financial receipts/case evidence are retained privately for unresolved obligations;
 * no unapproved retention duration or financial deletion is inferred here. */
export async function exportProtectedCommerce(tx:Prisma.TransactionClient,userId:string){
 const [schema]=await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"ProtectedCase"') IS NOT NULL AS ready`;
 if(!schema.ready)return null;
 const cases=await tx.$queryRaw<unknown[]>`SELECT c.id,c."orderId",c.kind,c.state,c.reason,c.version,c."createdAt",COALESCE((SELECT jsonb_agg(jsonb_build_object('lineId',u."lineId",'ordinal',u.ordinal,'amountMinor',u."amountMinor"::text)) FROM "ProtectedCaseUnit" u WHERE u."caseId"=c.id),'[]'::jsonb) AS units,COALESCE((SELECT jsonb_agg(jsonb_build_object('action',e.action,'evidence',e.evidence,'createdAt',e."createdAt") ORDER BY e."createdAt",e.id) FROM "ProtectedCaseEvent" e WHERE e."caseId"=c.id),'[]'::jsonb) AS events FROM "ProtectedCase" c WHERE c."userId"=${userId} ORDER BY c."createdAt",c.id`;
 const allocations=await tx.$queryRaw<unknown[]>`SELECT a.id,a."orderId",a.state,a.currency,a."amountMinor"::text AS "amountMinor",a."partnerMinor"::text AS "partnerMinor",a."reserveMinor"::text AS "reserveMinor",a."deliveredAt" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" WHERE p."ownerId"=${userId} ORDER BY a.id`;
 const refunds=await tx.$queryRaw<unknown[]>`SELECT i.id,i."caseId",i."amountMinor"::text AS "amountMinor",i.currency,i.state,i."createdAt" FROM "ProtectedRefundIntent" i JOIN "ProtectedCase" c ON c.id=i."caseId" WHERE c."userId"=${userId} ORDER BY i."createdAt",i.id`;
 return {cases,allocations,refunds,retention:{financialHistory:'PRESERVED_PRIVATE',duration:'AWAITING_APPROVED_POLICY',publicEvidence:false}};
}
