import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {partnerId as idInput} from '../domain/validation';
import {partnerChannelInput} from '../domain/publication';
import {derivePerformanceFacts} from './sources';
import type {PerformanceCohort,EvidenceScope,PartnerPerformanceFacts,PerformanceSource} from './types';
type Row=Omit<PerformanceSource,'occurredAt'>&{occurredAt:Date};
export class PartnerPerformanceSources {
 constructor(private client:PrismaClient){}
 async readPartnerPerformanceFacts(partnerId:string,cohort:PerformanceCohort,cutoff:Date,options:{from?:Date;scope?:EvidenceScope;sourceLimit?:number;transaction?:Prisma.TransactionClient}={}):Promise<PartnerPerformanceFacts>{
  idInput.parse(partnerId);partnerChannelInput.parse(cohort);z.date().parse(cutoff);
  const from=z.date().parse(options.from??new Date(0)),scope=z.enum(['REAL','TEST_ONLY']).parse(options.scope??'REAL'),limit=z.number().int().min(1).max(50000).parse(options.sourceLimit??10000);
  if(from>cutoff)throw new Error('INVALID_WINDOW');if(scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');
  const read=async(tx:Prisma.TransactionClient)=>{
   const sources:PerformanceSource[]=[];let after='';
   for(;;){
    const take=Math.min(250,limit+1-sources.length);
    const rows=await tx.$queryRaw<Row[]>(Prisma.sql`
     WITH attributed AS MATERIALIZED (
      SELECT l.*,a."partnerId",a."shipBy" FROM "SellerAllocationLine" l
      JOIN "SellerAllocation" a ON a.id=l."allocationId"
      JOIN "PartnerListingRevision" lr ON lr.id=l."listingRevisionId" AND lr."partnerId"=a."partnerId"
      JOIN "ProtectedOrder" po ON po."orderId"=l."orderId"
      JOIN "ProtectionPolicyRevision" policy ON policy.id=po."policyRevisionId"
      JOIN "PhysicalOrder" o ON o.id=l."orderId"
      WHERE a."partnerId"=${partnerId} AND lr.channel=${cohort} AND policy.scope=${scope}
       AND o.status='PAID' AND o."paymentStatus"='PAID' AND o."createdAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC')
     ), dispatches AS MATERIALIZED (
      SELECT DISTINCT ON(l.id,u.ordinal) 'dispatch:'||l.id||':'||u.ordinal AS key,'DISPATCHED_UNIT'::text AS kind,
       f.id||':'||e.id AS version,e."occurredAt" AS "occurredAt",NULL::int AS score,
       CASE WHEN l."shipBy" IS NULL THEN NULL ELSE e."occurredAt"<=l."shipBy" END AS "onTime"
      FROM attributed l JOIN "FulfillmentUnit" u ON u."lineId"=l.id JOIN "Fulfillment" f ON f.id=u."fulfillmentId"
      JOIN "FulfillmentEvent" e ON e."fulfillmentId"=f.id AND e.kind='CARRIER_ACCEPTED'
      WHERE f.state IN ('CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED') AND e."createdAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') AND e."occurredAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC')
      ORDER BY l.id,u.ordinal,e."occurredAt",e.id
     ), deliveries AS MATERIALIZED (
      SELECT DISTINCT ON(l.id,u.ordinal) 'delivery:'||l.id||':'||u.ordinal AS key,'DELIVERED_UNIT'::text AS kind,
       f.id||':'||f.version||':'||d.id AS version,d."occurredAt" AS "occurredAt",NULL::int AS score,
       CASE WHEN l."shipBy" IS NULL THEN NULL ELSE a."occurredAt"<=l."shipBy" END AS "onTime",l.id AS "lineId"
      FROM attributed l JOIN "FulfillmentUnit" u ON u."lineId"=l.id JOIN "Fulfillment" f ON f.id=u."fulfillmentId"
      JOIN LATERAL(SELECT e.id,e."occurredAt" FROM "FulfillmentEvent" e WHERE e."fulfillmentId"=f.id AND e.kind='DELIVERED' AND e."createdAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') AND e."occurredAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') ORDER BY e."occurredAt",e.id LIMIT 1)d ON true
      JOIN LATERAL(SELECT e."occurredAt" FROM "FulfillmentEvent" e WHERE e."fulfillmentId"=f.id AND e.kind='CARRIER_ACCEPTED' AND e."createdAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') AND e."occurredAt"<=d."occurredAt" ORDER BY e."occurredAt",e.id LIMIT 1)a ON true
      WHERE f.state='DELIVERED' AND f."deliveredAt" IS NOT NULL ORDER BY l.id,u.ordinal,d."occurredAt",f.id
     ), all_sources AS (
      SELECT key,kind,version,"occurredAt",score,"onTime" FROM deliveries
      UNION ALL
      SELECT * FROM dispatches
      UNION ALL
      SELECT 'cancel:'||l.id||':'||c.ordinal,'CANCELED_UNIT',c."caseId",c."createdAt",NULL::int,NULL::boolean FROM attributed l JOIN "ProtectedUnitCancellation" c ON c."lineId"=l.id
      UNION ALL
      SELECT 'review:'||r.id,'PRODUCT_REVIEW',r.version::text,r."updatedAt",r.score,NULL::boolean
      FROM attributed l JOIN "ProductRating" r ON r."qualifyingOrderId"=l."orderId" AND r."productId"=l."productId"
      JOIN users reviewer ON reviewer.id=r."userId" JOIN "Product" p ON p.id=r."productId"
      WHERE r.visibility='PUBLISHED' AND reviewer."deletedAt" IS NULL AND p."publishedRevisionId" IS NOT NULL AND p.state<>'Archived' AND p.storefront IN ('TRAVEL_SHOP','SOUVENIR_SHOP')
       AND r."updatedAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') AND EXISTS(SELECT 1 FROM deliveries d WHERE d."lineId"=l.id)
      UNION ALL
      SELECT 'case:'||c.id||':'||l.id||':'||u.ordinal,'RESOLVED_CASE_UNIT',c.state||':'||c.version,e."createdAt",NULL::int,NULL::boolean
      FROM attributed l JOIN "ProtectedCaseUnit" u ON u."lineId"=l.id JOIN "ProtectedCase" c ON c.id=u."caseId"
      JOIN LATERAL(SELECT max(e."createdAt") AS "createdAt" FROM "ProtectedCaseEvent" e WHERE e."caseId"=c.id)e ON e."createdAt" IS NOT NULL
      WHERE c.state IN ('REFUNDED','CLOSED_NO_REFUND','REJECTED','WITHDRAWN')
      UNION ALL
      SELECT 'service:'||r.id,'SERVICE_REPORT',r.version::text,r."updatedAt",r.score,NULL::boolean
      FROM "ServiceReview" r JOIN users reviewer ON reviewer.id=r."userId"
      WHERE ${cohort} IN ('TOURS','STAYS') AND r.visibility='PUBLISHED' AND reviewer."deletedAt" IS NULL AND r."updatedAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC')
       AND EXISTS(SELECT 1 FROM "PartnerLiveSupply" v WHERE v."partnerId"=${partnerId} AND v.channel=${cohort} AND (v."expiresAt" IS NULL OR v."expiresAt">CURRENT_TIMESTAMP) AND ((v."contentId"=r."contentId" AND v.kind='TOUR') OR (v."accommodationId"=r."accommodationId" AND v.kind='STAY')))
     ) SELECT * FROM all_sources WHERE key>${after} AND "occurredAt">=(${from}::timestamptz AT TIME ZONE 'UTC') AND "occurredAt"<=(${cutoff}::timestamptz AT TIME ZONE 'UTC') ORDER BY key LIMIT ${take}
    `);
    for(const row of rows)sources.push({...row,occurredAt:row.occurredAt.toISOString(),...(row.score===null?{score:undefined}:{}),...(row.onTime===null?{onTime:null}:{})});
    if(sources.length>limit)throw new Error('SOURCE_LIMIT_EXCEEDED');
    if(rows.length<take)break;after=rows.at(-1)!.key;
   }
   return derivePerformanceFacts(partnerId,cohort,scope,from,cutoff,sources);
  };
  if(options.transaction)return read(options.transaction);
  return this.client.$transaction(async tx=>{await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');return read(tx);},{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead,timeout:15000});
 }
}
