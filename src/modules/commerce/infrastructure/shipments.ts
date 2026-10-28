import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON} from '../../partners/domain/publication';
import {partnerId,expectedVersionInput,requestKeyInput} from '../../partners/domain/validation';
import {protectionPolicy} from '../../settlements/domain/policy';
import {allocationTransition,shipmentTransition,shipmentQuantities,type AllocationState,type ShipmentState} from '../domain/shipment';
import {shippingAddress} from '../domain/checkout';
type Tx=Prisma.TransactionClient;
export interface CarrierProofProvider {name:string;scope:'TEST_ONLY'|'REAL';verify(raw:string,signature:string):unknown;}
type Allocation={id:string;orderId:string;partnerId:string;ownerId:string;buyerId:string;profileState:string;state:AllocationState;version:number;acceptBy:Date|null;shipBy:Date|null;policySnapshot:unknown};
type Line={id:string;productId:string;quantity:number;planned:number};
type Shipment={id:string;allocationId:string;state:ShipmentState;version:number;deliveredAt:Date|null;createdAt:Date};
type VerifiedProof={provider:string;eventId:string;payloadHash:string;occurredAt:string};
const hash=(value:unknown)=>createHash('sha256').update(canonicalJSON(value)).digest('hex');
const trackingInput=z.object({carrier:z.string().trim().min(2).max(120),tracking:z.string().trim().min(3).max(120),lines:z.array(z.object({id:partnerId,quantity:z.number().int().min(1).max(99)}).strict()).min(1).max(100)}).strict();
const proofInput=z.object({kind:z.enum(['CARRIER_ACCEPTED','IN_TRANSIT','DELIVERED']),proof:z.string().trim().min(5).max(500)}).strict();
async function allocation(tx:Tx,id:string){const [row]=await tx.$queryRaw<Allocation[]>`SELECT a.*,p."ownerId",p.state AS "profileState",o."userId" AS "buyerId",po."policySnapshot" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN "PhysicalOrder" o ON o.id=a."orderId" JOIN "ProtectedOrder" po ON po."orderId"=o.id WHERE a.id=${id}`;if(!row)throw new Error('NOT_FOUND');return row;}
async function lines(tx:Tx,id:string){return tx.$queryRaw<Line[]>`SELECT l.id,l."productId",(l.quantity-(SELECT count(*) FROM "ProtectedUnitCancellation" c WHERE c."lineId"=l.id))::int AS quantity,COALESCE(sum(f.quantity) FILTER(WHERE s.state<>'CANCELED'),0)::int AS planned FROM "SellerAllocationLine" l LEFT JOIN "FulfillmentLine" f ON f."lineId"=l.id LEFT JOIN "Fulfillment" s ON s.id=f."fulfillmentId" WHERE l."allocationId"=${id} GROUP BY l.id ORDER BY l."productId"`;}
async function paid(tx:Tx,id:string){const row=await tx.physicalOrder.findUnique({where:{id},select:{status:true,paymentStatus:true,events:{where:{outcome:'success'},take:1,select:{id:true}}}});if(row?.status!=='PAID'||row.paymentStatus!=='PAID'||!row.events.length)throw new Error('PAYMENT_REQUIRED');}
async function append(tx:Tx,actorId:string,a:Allocation,key:string,payloadHash:string,result:object,action:string,evidence?:string){
 await tx.$executeRaw`INSERT INTO "ProtectedCommand" ("actorId","requestKey","payloadHash","orderId",result) VALUES (${actorId},${key},${payloadHash},${a.orderId},${JSON.stringify(result)}::jsonb)`;
 await tx.$executeRaw`INSERT INTO "ProtectedEvent" (id,"orderId","allocationId","actorId",action,metadata) VALUES (${randomUUID()},${a.orderId},${a.id},${actorId},${action},${JSON.stringify(evidence?{operatorEvidence:evidence}:{})}::jsonb)`;
}
/** Called only inside the existing verified-payment transaction, under buyer/stock locks. */
export async function initializeProtectedPayment(tx:Tx,orderId:string,now:Date){
 const [exists]=await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"ProtectedOrder"') IS NOT NULL AS ready`;if(!exists.ready)return;
 const [order]=await tx.$queryRaw<{policySnapshot:unknown}[]>`SELECT "policySnapshot" FROM "ProtectedOrder" WHERE "orderId"=${orderId}`;if(!order)return;
 const policy=protectionPolicy.parse(order.policySnapshot);await tx.$executeRaw`UPDATE "SellerAllocation" SET "acceptBy"=(${new Date(+now+policy.acceptanceMs)}::timestamptz AT TIME ZONE 'UTC'),"updatedAt"=(${now}::timestamptz AT TIME ZONE 'UTC') WHERE "orderId"=${orderId} AND "acceptBy" IS NULL`;
}
export class ProtectedShipments {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{clock?:()=>Date;eliUserId?:string}={}){this.clock=options.clock??(()=>new Date());}
 private async scoped(tx:Tx,actorId:string,id:string,permission:'SELLER'|'BUYER'|'OPERATOR'){
  partnerId.parse(actorId);partnerId.parse(id);const initial=await allocation(tx,id);
  const participants=await tx.$queryRaw<{ownerId:string;partnerId:string}[]>`SELECT p."ownerId",p.id AS "partnerId" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" WHERE a."orderId"=${initial.orderId}`;
  const userIds=[...new Set([actorId,initial.buyerId,...participants.map(p=>p.ownerId)])].sort();
  await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(userIds)}) ORDER BY id FOR NO KEY UPDATE`);
  const actor=await tx.user.findUnique({where:{id:actorId},include:{roles:true}});if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
  if(permission==='SELLER'&&actorId!==initial.ownerId||permission==='BUYER'&&actorId!==initial.buyerId)throw new Error('NOT_FOUND');
  if(permission==='OPERATOR'&&actorId!==this.options.eliUserId&&!actor.roles.some(r=>['Admin','Super Admin'].includes(r.role)))throw new Error('FORBIDDEN');
  const partnerIds=participants.map(p=>p.partnerId).sort();await tx.$queryRaw(Prisma.sql`SELECT id FROM "PartnerProfile" WHERE id IN (${Prisma.join(partnerIds)}) ORDER BY id FOR UPDATE`);
  const productIds=await tx.$queryRaw<{productId:string}[]>`SELECT "productId" FROM "PhysicalOrderItem" WHERE "orderId"=${initial.orderId} ORDER BY "productId"`;
  await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(productIds.map(p=>p.productId))}) ORDER BY id FOR UPDATE`);
  await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(productIds.map(p=>p.productId))}) ORDER BY "productId" FOR UPDATE`);
  await tx.$queryRaw`SELECT id FROM "PhysicalOrder" WHERE id=${initial.orderId} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "SellerAllocation" WHERE id=${id} FOR UPDATE`;
  const current=await allocation(tx,id);if(current.ownerId!==initial.ownerId)throw new Error('CONFLICT');
  if(permission==='SELLER'&&(current.profileState!=='PUBLISHED'||(await tx.user.findUnique({where:{id:current.ownerId}}))?.deletedAt))throw new Error('PARTNER_UNAVAILABLE');return current;
 }
 private async replay<T>(tx:Tx,actorId:string,key:string,payloadHash:string){const [row]=await tx.$queryRaw<{payloadHash:string;result:T}[]>`SELECT "payloadHash",result FROM "ProtectedCommand" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;if(!row)return null;if(row.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return row.result;}
 async readSeller(actorId:string,id:string){return this.readAllocation(actorId,id,'SELLER');}
 async readOperator(actorId:string,id:string){return this.readAllocation(actorId,id,'OPERATOR');}
 private async readAllocation(actorId:string,id:string,permission:'SELLER'|'OPERATOR'){return this.client.$transaction(async tx=>{const a=await this.scoped(tx,actorId,id,permission),items=await lines(tx,id);const shipments=await tx.$queryRaw<{id:string;state:string;version:number;tracking:string;carrier:string}[]>`SELECT id,state,version,tracking,carrier FROM "Fulfillment" WHERE "allocationId"=${id} ORDER BY "createdAt",id LIMIT 100`;const order=await tx.physicalOrder.findUniqueOrThrow({where:{id:a.orderId},select:{shipping:true,status:true,paymentStatus:true}});const shipping=order.status==='PAID'&&order.paymentStatus==='PAID'&&a.state==='ACCEPTED'?shippingAddress.parse(order.shipping):null;return {id:a.id,state:a.state,version:a.version,acceptBy:a.acceptBy?.toISOString()??null,shipBy:a.shipBy?.toISOString()??null,lines:items,shipments,shipping};});}
 async acceptAllocation(actorId:string,id:string,version:number,key:string){return this.decide(actorId,id,version,'ACCEPTED',key);}
 async rejectAllocation(actorId:string,id:string,version:number,key:string){return this.decide(actorId,id,version,'REJECTED',key);}
 async expireAllocation(actorId:string,id:string,version:number,key:string){return this.decide(actorId,id,version,'ACCEPTANCE_EXPIRED',key);}
 async acceptAllocationByOperator(actorId:string,id:string,version:number,evidence:string,key:string){return this.decide(actorId,id,version,'ACCEPTED',key,z.string().trim().min(5).max(1000).parse(evidence));}
 private async decide(actorId:string,id:string,version:number,next:AllocationState,key:string,operatorEvidence?:string){
  expectedVersionInput.parse(version);requestKeyInput.parse(key);const payloadHash=hash(['allocation',id,version,next,...(operatorEvidence?[operatorEvidence]:[])]);
  return this.client.$transaction(async tx=>{const a=await this.scoped(tx,actorId,id,next==='ACCEPTANCE_EXPIRED'||operatorEvidence?'OPERATOR':'SELLER'),prior=await this.replay<{version:number}>(tx,actorId,key,payloadHash);if(prior)return prior;
   await paid(tx,a.orderId);if(a.version!==version)throw new Error('CONFLICT');if(!a.acceptBy)throw new Error('PAYMENT_REQUIRED');const now=this.clock();allocationTransition(a.state,next,now,a.acceptBy);
   const policy=protectionPolicy.parse(a.policySnapshot),shipBy=next==='ACCEPTED'?new Date(+now+policy.shipMs):null;
   if(next!=='ACCEPTED')for(const line of await lines(tx,id)){
    const item=await tx.physicalOrderItem.findUniqueOrThrow({where:{orderId_productId:{orderId:a.orderId,productId:line.productId}}});if(item.state!=='COMMITTED')throw new Error('INVALID_RESERVATION');
    await tx.stock.update({where:{productId:line.productId},data:{committed:{decrement:line.quantity},version:{increment:1}}});await tx.physicalOrderItem.update({where:{orderId_productId:{orderId:a.orderId,productId:line.productId}},data:{state:'RELEASED'}});
   }
   await tx.$executeRaw`UPDATE "SellerAllocation" SET state=${next},version=version+1,"acceptedAt"=(${next==='ACCEPTED'?now:null}::timestamptz AT TIME ZONE 'UTC'),"shipBy"=(${shipBy}::timestamptz AT TIME ZONE 'UTC'),"updatedAt"=(${now}::timestamptz AT TIME ZONE 'UTC') WHERE id=${id}`;
   const result={version:version+1};await append(tx,actorId,a,key,payloadHash,result,operatorEvidence?'OPERATOR_'+next:next,operatorEvidence);return result;
  });
 }
 async submitTracking(actorId:string,id:string,version:number,input:unknown,key:string){return this.tracking(actorId,id,version,input,key);}
 async submitTrackingByOperator(actorId:string,id:string,version:number,input:unknown,evidence:string,key:string){return this.tracking(actorId,id,version,input,key,z.string().trim().min(5).max(1000).parse(evidence));}
 private async tracking(actorId:string,id:string,version:number,input:unknown,key:string,operatorEvidence?:string){
  expectedVersionInput.parse(version);requestKeyInput.parse(key);const command=trackingInput.parse(input),payloadHash=hash(['tracking',id,version,command,...(operatorEvidence?[operatorEvidence]:[])]);
  return this.client.$transaction(async tx=>{const a=await this.scoped(tx,actorId,id,operatorEvidence?'OPERATOR':'SELLER'),prior=await this.replay<{id:string;allocationVersion:number}>(tx,actorId,key,payloadHash);if(prior)return prior;
   await paid(tx,a.orderId);if(a.version!==version)throw new Error('CONFLICT');if(a.state!=='ACCEPTED')throw new Error('INVALID_TRANSITION');
   const selected=shipmentQuantities((await lines(tx,id)).map(l=>({id:l.id,quantity:l.quantity,dispatched:l.planned})),command.lines),shipmentId=randomUUID();
   await tx.$executeRaw`INSERT INTO "Fulfillment" (id,"allocationId",carrier,tracking,"createdById","createdAt") VALUES (${shipmentId},${id},${command.carrier},${command.tracking},${actorId},(${this.clock()}::timestamptz AT TIME ZONE 'UTC'))`;
   for(const line of selected)await tx.$executeRaw`INSERT INTO "FulfillmentLine" ("fulfillmentId","allocationId","lineId",quantity) VALUES (${shipmentId},${id},${line.id},${line.quantity})`;
   await tx.$executeRaw`UPDATE "SellerAllocation" SET version=version+1,"updatedAt"=(${this.clock()}::timestamptz AT TIME ZONE 'UTC') WHERE id=${id}`;const result={id:shipmentId,allocationVersion:version+1};await append(tx,actorId,a,key,payloadHash,result,operatorEvidence?'OPERATOR_TRACKING_SUBMITTED':'TRACKING_SUBMITTED',operatorEvidence);return result;
  });
 }
 private async evidence(actorId:string,id:string,version:number,command:z.infer<typeof proofInput>,key:string,buyer:boolean,verified?:VerifiedProof){
  partnerId.parse(id);expectedVersionInput.parse(version);requestKeyInput.parse(key);const payloadHash=hash([buyer?'buyer.receipt':'operator.evidence',id,version,command,verified??null]);
  const [identity]=await this.client.$queryRaw<Shipment[]>`SELECT * FROM "Fulfillment" WHERE id=${id}`;if(!identity)throw new Error('NOT_FOUND');
  return this.client.$transaction(async tx=>{const a=await this.scoped(tx,actorId,identity.allocationId,buyer?'BUYER':'OPERATOR'),prior=await this.replay<{id:string;version:number;state:ShipmentState}>(tx,actorId,key,payloadHash);if(prior)return prior;
   await paid(tx,a.orderId);const [shipment]=await tx.$queryRaw<Shipment[]>`SELECT * FROM "Fulfillment" WHERE id=${id} FOR UPDATE`;
   if(verified){const [previous]=await tx.$queryRaw<{payloadHash:string;fulfillmentId:string}[]>`SELECT "payloadHash","fulfillmentId" FROM "FulfillmentEvent" WHERE provider=${verified.provider} AND "providerEventId"=${verified.eventId}`;if(previous){if(previous.payloadHash!==verified.payloadHash||previous.fulfillmentId!==id)throw new Error('IDEMPOTENCY_CONFLICT');return {id,replayed:true};}}
   if(shipment.version!==version)throw new Error('CONFLICT');shipmentTransition(shipment.state,command.kind);const now=this.clock(),occurredAt=verified?new Date(verified.occurredAt):now;
   const [last]=await tx.$queryRaw<{at:Date|null}[]>`SELECT max("occurredAt") AS at FROM "FulfillmentEvent" WHERE "fulfillmentId"=${id}`;
   if(!Number.isFinite(+occurredAt)||+occurredAt>+now||+occurredAt<+shipment.createdAt||last.at&&+occurredAt<+last.at)throw new Error('INVALID_EVIDENCE_TIME');
   if(command.kind==='CARRIER_ACCEPTED'){
    const items=await tx.$queryRaw<{productId:string;quantity:number;lineId:string}[]>`SELECT l."productId",f.quantity,l.id AS "lineId" FROM "FulfillmentLine" f JOIN "SellerAllocationLine" l ON l.id=f."lineId" WHERE f."fulfillmentId"=${id} ORDER BY l."productId"`;
    for(const item of items){await tx.stock.update({where:{productId:item.productId},data:{onHand:{decrement:item.quantity},committed:{decrement:item.quantity},version:{increment:1}}});
     const [count]=await tx.$queryRaw<{sent:number;quantity:number}[]>`SELECT (l.quantity-(SELECT count(*) FROM "ProtectedUnitCancellation" c WHERE c."lineId"=l.id))::int AS quantity,COALESCE(sum(f.quantity) FILTER (WHERE s.state NOT IN ('TRACKING_SUBMITTED','CANCELED') OR s.id=${id}),0)::int AS sent FROM "SellerAllocationLine" l JOIN "FulfillmentLine" f ON f."lineId"=l.id JOIN "Fulfillment" s ON s.id=f."fulfillmentId" WHERE l.id=${item.lineId} GROUP BY l.id`;
     if(count.sent===count.quantity)await tx.physicalOrderItem.update({where:{orderId_productId:{orderId:a.orderId,productId:item.productId}},data:{state:'FULFILLED'}});
    }
   }
   await tx.$executeRaw`UPDATE "Fulfillment" SET state=${command.kind},version=version+1,"deliveredAt"=(${command.kind==='DELIVERED'?now:null}::timestamptz AT TIME ZONE 'UTC') WHERE id=${id}`;
   await tx.$executeRaw`INSERT INTO "FulfillmentEvent" (id,"fulfillmentId",provider,"providerEventId","payloadHash",kind,provenance,"actorId",proof,"occurredAt","createdAt") VALUES (${randomUUID()},${id},${verified?.provider??(buyer?'buyer-confirmation':'operator-review')},${verified?.eventId??(actorId+':'+key)},${verified?.payloadHash??payloadHash},${command.kind},${verified?'CARRIER_VERIFIED':buyer?'BUYER_CONFIRMED':'OPERATOR_REVIEW'},${actorId},${command.proof},(${occurredAt}::timestamptz AT TIME ZONE 'UTC'),(${now}::timestamptz AT TIME ZONE 'UTC'))`;
   if(command.kind==='DELIVERED'){
    const [complete]=await tx.$queryRaw<{complete:boolean}[]>`SELECT NOT EXISTS(SELECT 1 FROM "SellerAllocationLine" l WHERE l."allocationId"=${a.id} AND l.quantity-(SELECT count(*) FROM "ProtectedUnitCancellation" c WHERE c."lineId"=l.id)<>(SELECT COALESCE(sum(f.quantity),0) FROM "FulfillmentLine" f JOIN "Fulfillment" s ON s.id=f."fulfillmentId" WHERE f."lineId"=l.id AND s.state='DELIVERED')) AS complete`;
    if(complete.complete)await tx.$executeRaw`UPDATE "SellerAllocation" SET "deliveredAt"=(${now}::timestamptz AT TIME ZONE 'UTC'),version=version+1,"updatedAt"=(${now}::timestamptz AT TIME ZONE 'UTC') WHERE id=${a.id}`;
   }
   const result={id,version:version+1,state:command.kind};await append(tx,actorId,a,key,payloadHash,result,buyer?'BUYER_CONFIRMED':command.kind);return result;
  });
 }
 async confirmReceipt(actorId:string,id:string,version:number,key:string){return this.evidence(actorId,id,version,{kind:'DELIVERED',proof:'Authenticated buyer confirmed receipt'},key,true);}
 async reviewCarrierEvidence(actorId:string,id:string,version:number,input:unknown,key:string){return this.evidence(actorId,id,version,proofInput.parse(input),key,false);}
 async recordVerifiedCarrierEvent(actorId:string,provider:CarrierProofProvider,raw:string,signature:string,version:number,key:string){
  // Adapter verification/IO is outside the transaction. Only an authenticated
  // operator can ingest a proof; no caller-supplied state is trusted directly.
  if(provider.scope==='REAL')throw new Error('REAL_CARRIER_UNAVAILABLE');
  if(provider.scope!=='TEST_ONLY'||process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');
  z.string().min(2).max(120).regex(/^[a-z0-9_-]+$/).parse(provider.name);if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_EVIDENCE');
  const verified=z.object({fulfillmentId:partnerId,eventId:partnerId,kind:proofInput.shape.kind,proof:proofInput.shape.proof,occurredAt:z.iso.datetime()}).strict().parse(provider.verify(raw,signature));
  return this.evidence(actorId,verified.fulfillmentId,version,{kind:verified.kind,proof:verified.proof},key,false,{provider:provider.name,eventId:verified.eventId,payloadHash:createHash('sha256').update(raw).digest('hex'),occurredAt:verified.occurredAt});
 }
}
