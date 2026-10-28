import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {partnerId,expectedVersionInput,requestKeyInput} from '../../partners/domain/validation';
import {canonicalJSON} from '../../partners/domain/publication';
import {settlementScope} from '../../settlements/infrastructure/eligibility';
import {postLedgerTransaction} from '../../settlements/infrastructure/repository';
import {protectionPolicy} from '../../settlements/domain/policy';
import {claimUnitAmounts} from '../domain/returns';
import {moveLiability} from '../../settlements/domain/ledger';
import {minor} from '../../settlements/domain/money';
import {FinanceAuthority} from '../../settlements/infrastructure/finance-authority';

type Tx=Prisma.TransactionClient;
type Result={id:string;version:number;state:string};
type Case={id:string;orderId:string;userId:string;kind:'DISPUTE'|'RETURN';state:string;version:number;reason:string};
type SourceLine={id:string;orderId:string;allocationId:string;productId:string;quantity:number;amountMinor:bigint;partnerMinor:bigint;platformMinor:bigint;reserveMinor:bigint;currency:string};
type Unit={lineId:string;allocationId:string;productId:string;currency:string;ordinal:number;gross:string;partner:string;platform:string;reserve:string};
const selectionInput=z.array(z.object({lineId:partnerId,quantity:z.number().int().min(1).max(99)}).strict()).min(1).max(20).refine(rows=>new Set(rows.map(r=>r.lineId)).size===rows.length);
const reasonInput=z.string().trim().min(1).max(4000),evidenceInput=z.string().trim().min(5).max(4000);
const hash=(x:unknown)=>createHash('sha256').update(canonicalJSON(x)).digest('hex');
function parameters(actorId:string,id:string,key?:string,version?:number){partnerId.parse(actorId);partnerId.parse(id);if(key)requestKeyInput.parse(key);if(version!==undefined)expectedVersionInput.parse(version);}
async function identity(tx:Tx,id:string){const [row]=await tx.$queryRaw<Case[]>`SELECT * FROM "ProtectedCase" WHERE id=${id}`;if(!row)throw new Error('NOT_FOUND');return row;}
async function header(tx:Tx,id:string){
 const [row]=await tx.$queryRaw<{userId:string;policySnapshot:unknown;partnerId:string}[]>`SELECT o."userId",p."policySnapshot",a."partnerId" FROM "PhysicalOrder" o JOIN "ProtectedOrder" p ON p."orderId"=o.id JOIN "SellerAllocation" a ON a."orderId"=o.id WHERE o.id=${id} ORDER BY a.id LIMIT 1`;
 if(!row)throw new Error('NOT_FOUND');return row;
}
async function previous(tx:Tx,actorId:string,key:string,payloadHash:string){
 const [event]=await tx.$queryRaw<{payloadHash:string;result:Result}[]>`SELECT "payloadHash",result FROM "ProtectedCaseEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;
 if(!event)return null;if(event.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return event.result;
}
async function append(tx:Tx,actorId:string,key:string,payloadHash:string,result:Result,action:string,evidence:string){
 await tx.$executeRaw`INSERT INTO "ProtectedCaseEvent" (id,"caseId","actorId","requestKey","payloadHash",action,evidence,result) VALUES (${randomUUID()},${result.id},${actorId},${key},${payloadHash},${action},${evidence},${JSON.stringify(result)}::jsonb)`;
 await tx.auditEvent.create({data:{actorId,resourceId:result.id,action:'protected_case.'+action.toLowerCase(),metadata:{version:result.version}}});
}
async function balances(tx:Tx,id:string){
 const rows=await tx.$queryRaw<{account:string;amount:bigint}[]>`SELECT account,COALESCE(sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END),0)::bigint AS amount FROM "LedgerEntry" WHERE "allocationId"=${id} GROUP BY account`;
 return new Map(rows.map(r=>[r.account,r.amount]));
}
/** Private claims boundary. Actors come from session guards; every write rechecks
 * live ownership/Finance grant under the same locks used for payout and shipment.
 */
export class ProtectedCases {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date}={}){this.clock=options.clock??(()=>new Date());}
 async openDispute(actorId:string,orderId:string,lines:unknown,reason:string,key:string){return this.open(actorId,orderId,lines,reason,key,'DISPUTE');}
 async openReturn(actorId:string,orderId:string,lines:unknown,reason:string,key:string){return this.open(actorId,orderId,lines,reason,key,'RETURN');}
 async openLatePaymentCase(actorId:string,orderId:string,reason:string,key:string){
  parameters(actorId,orderId,key);await new FinanceAuthority(this.client,this.options).check(actorId);
  const lines=await this.client.$queryRaw<{lineId:string;quantity:number}[]>`SELECT l.id AS "lineId",(l.quantity-(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN')))::int AS quantity FROM "SellerAllocationLine" l WHERE l."orderId"=${orderId} AND l.quantity>(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN')) ORDER BY l.id LIMIT 20`;
  return this.open(actorId,orderId,lines,reason,key,'DISPUTE',true);
 }
 async openUnfulfilledAllocationCase(actorId:string,allocationId:string,reason:string,key:string){
  parameters(actorId,allocationId,key);await new FinanceAuthority(this.client,this.options).check(actorId);
  const [a]=await this.client.$queryRaw<{orderId:string}[]>`SELECT "orderId" FROM "SellerAllocation" WHERE id=${allocationId}`;if(!a)throw new Error('NOT_FOUND');
  const lines=await this.client.$queryRaw<{lineId:string;quantity:number}[]>`SELECT l.id AS "lineId",(l.quantity-(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN')))::int AS quantity FROM "SellerAllocationLine" l WHERE l."allocationId"=${allocationId} AND l.quantity>(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN')) ORDER BY l.id LIMIT 20`;
  return this.open(actorId,a.orderId,lines,reason,key,'DISPUTE',true,allocationId);
 }
 async respondSeller(actorId:string,id:string,allocationId:string,version:number,evidence:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);partnerId.parse(allocationId);evidence=evidenceInput.parse(evidence);const payloadHash=hash(['seller.response',id,allocationId,version,evidence]);
  return this.client.$transaction(async tx=>{
   const c=await identity(tx,id),[allocation]=await tx.$queryRaw<{partnerId:string}[]>`SELECT a."partnerId" FROM "SellerAllocation" a WHERE a.id=${allocationId} AND a."orderId"=${c.orderId} AND EXISTS(SELECT 1 FROM "ProtectedCaseUnit" u WHERE u."caseId"=${id} AND u."allocationId"=a.id)`;
   if(!allocation)throw new Error('NOT_FOUND');
   const {profile}=await settlementScope(tx,actorId,allocation.partnerId,this.options.eliUserId,c.orderId);
   if(profile.ownerId!==actorId)throw new Error('NOT_FOUND');
   await tx.$queryRaw`SELECT id FROM "ProtectedCase" WHERE id=${id} FOR UPDATE`;const current=await identity(tx,id),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(current.version!==version)throw new Error('CONFLICT');
   // Appending a response never reopens/reverses a financial decision or moves cash.
   await tx.$executeRaw`UPDATE "ProtectedCase" SET version=version+1 WHERE id=${id}`;
   const result={id,state:current.state,version:version+1};await append(tx,actorId,key,payloadHash,result,'SELLER_RESPONSE',evidence);return result;
  });
 }
 async submitReturnTracking(actorId:string,id:string,version:number,input:unknown,key:string):Promise<Result>{
  parameters(actorId,id,key,version);const value=z.object({carrier:z.string().trim().min(2).max(120),tracking:z.string().trim().min(3).max(120)}).strict().parse(input),payloadHash=hash(['return.tracking',id,version,value]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,false),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(c.kind!=='RETURN'||c.state!=='RETURN_EXPECTED')throw new Error('INVALID_TRANSITION');
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state='RETURN_IN_TRANSIT',version=version+1 WHERE id=${id}`;
   const result={id,state:'RETURN_IN_TRANSIT',version:version+1};await append(tx,actorId,key,payloadHash,result,'RETURN_TRACKING',JSON.stringify(value));return result;
  });
 }
 async recordRecoveryFunding(actorId:string,provider:{name:string;scope:string;verify(raw:string,signature:string):unknown},raw:string,signature:string,key:string){
  partnerId.parse(actorId);requestKeyInput.parse(key);
  if(provider.scope!=='TEST_ONLY')throw new Error('REAL_PROVIDER_UNAVAILABLE');if(process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');
  z.string().min(2).max(120).regex(/^[a-zA-Z0-9_-]+$/).parse(provider.name);if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_PROOF');
  const proof=z.object({eventId:partnerId,caseId:partnerId,allocationId:partnerId,amountMinor:minor.refine(v=>BigInt(v)>0n),currency:z.string().regex(/^[A-Z]{3}$/),source:z.string().min(1).max(200),occurredAt:z.iso.datetime(),outcome:z.literal('success')}).strict().parse(provider.verify(raw,signature));
  const payloadHash=hash(['recovery',provider.name,proof]),receiptHash=createHash('sha256').update(raw).digest('hex');
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,proof.caseId,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return {id:prior.id};
   const [duplicate]=await tx.$queryRaw<{caseId:string;payloadHash:string}[]>`SELECT "caseId","payloadHash" FROM "ProtectedRecoveryReceipt" WHERE provider=${provider.name} AND "eventId"=${proof.eventId}`;
   if(duplicate){if(duplicate.payloadHash!==receiptHash)throw new Error('IDEMPOTENCY_CONFLICT');return {id:duplicate.caseId};}
   if(c.state!=='NEEDS_FUNDING')throw new Error('INVALID_TRANSITION');
   if(((await balances(tx,proof.allocationId)).get('PARTNER_INFLIGHT')??0n)>0n)throw new Error('PAYOUT_RECONCILIATION_REQUIRED');
   const h=await header(tx,c.orderId),policy=protectionPolicy.parse(h.policySnapshot);
   const [scope]=await tx.$queryRaw<{scope:string}[]>`SELECT p.scope FROM "ProtectedOrder" o JOIN "ProtectionPolicyRevision" p ON p.id=o."policyRevisionId" WHERE o."orderId"=${c.orderId}`;
   if(scope.scope!=='TEST_ONLY'||proof.source!==policy.recoverySource||proof.currency!==policy.currency||+new Date(proof.occurredAt)>+this.clock())throw new Error('RECOVERY_PROOF_MISMATCH');
   const [need]=await tx.$queryRaw<{partner:bigint;held:bigint;funded:bigint}[]>`SELECT COALESCE(sum(u."partnerMinor"::numeric),0)::bigint AS partner,(SELECT COALESCE(sum("amountMinor"::numeric),0)::bigint FROM "ProtectedCaseHold" WHERE "caseId"=${c.id} AND "allocationId"=${proof.allocationId}) AS held,(SELECT COALESCE(sum("amountMinor"::numeric),0)::bigint FROM "ProtectedRecoveryReceipt" WHERE "caseId"=${c.id} AND "allocationId"=${proof.allocationId}) AS funded FROM "ProtectedCaseUnit" u WHERE u."caseId"=${c.id} AND u."allocationId"=${proof.allocationId}`;
   if(BigInt(proof.amountMinor)>need.partner-need.held-need.funded)throw new Error('RECOVERY_EXCEEDS_OBLIGATION');
   const id=randomUUID(),common={orderId:c.orderId,currency:proof.currency,paymentEventId:null},entry={allocationId:proof.allocationId,currency:proof.currency,amountMinor:proof.amountMinor};
   const funding=await postLedgerTransaction(tx,{...common,sourceKey:'recovery-funding:'+id,kind:'RECOVERY_FUNDED'},[{...entry,account:'FUNDS',direction:'DEBIT'},{...entry,account:'COVERAGE_PAYABLE',direction:'CREDIT'}]);
   const debt=await postLedgerTransaction(tx,{...common,sourceKey:'recovery-debt:'+id,kind:'RECOVERY_RECOGNIZED'},[{...entry,account:'RECOVERY_RECEIVABLE',direction:'DEBIT'},{...entry,account:'PARTNER_DISPUTED',direction:'CREDIT'}]);
   await tx.$executeRaw`INSERT INTO "ProtectedRecoveryReceipt" (id,"caseId","allocationId","amountMinor",currency,provider,"eventId","payloadHash",source,payload,"actorId","fundingJournalId","debtJournalId") VALUES (${id},${c.id},${proof.allocationId},${BigInt(proof.amountMinor)},${proof.currency},${provider.name},${proof.eventId},${receiptHash},${proof.source},${JSON.stringify(proof)}::jsonb,${actorId},${funding.id},${debt.id})`;
   await tx.$executeRaw`UPDATE "ProtectedCase" SET version=version+1 WHERE id=${c.id}`;
   await append(tx,actorId,key,payloadHash,{id:c.id,state:c.state,version:c.version+1},'RECOVERY_FUNDED','Verified funding receipt '+id);return {id:c.id};
  });
 }
 async withdraw(actorId:string,id:string,version:number,reason:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);reason=evidenceInput.parse(reason);const payloadHash=hash(['withdraw',id,version,reason]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,false),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(c.state!=='OPEN')throw new Error('INVALID_TRANSITION');
   await this.releaseHolds(tx,c);
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state='WITHDRAWN',version=version+1 WHERE id=${id}`;
   const result={id,state:'WITHDRAWN',version:version+1};await append(tx,actorId,key,payloadHash,result,'WITHDRAWN',reason);return result;
  });
 }
 private async releaseHolds(tx:Tx,c:Case){
  const holds=await tx.$queryRaw<{id:string;allocationId:string;sourceAccount:'PARTNER_HELD'|'PARTNER_AVAILABLE'|'PARTNER_RESERVE';amountMinor:bigint;currency:string}[]>`SELECT h.*,a.currency FROM "ProtectedCaseHold" h JOIN "SellerAllocation" a ON a.id=h."allocationId" WHERE h."caseId"=${c.id} ORDER BY h."allocationId",h.id`;
  for(const h of holds){const balance=(await balances(tx,h.allocationId)).get('PARTNER_DISPUTED')??0n;await postLedgerTransaction(tx,{orderId:c.orderId,sourceKey:'case-release:'+c.id+':'+h.id,currency:h.currency,kind:'HOLD_RELEASED',paymentEventId:null},moveLiability({allocationId:h.allocationId,currency:h.currency,from:'PARTNER_DISPUTED',to:h.sourceAccount,amountMinor:h.amountMinor.toString(),sourceBalanceMinor:balance.toString()}));}
 }
 async disposeReturnedStock(actorId:string,id:string,version:number,disposition:unknown,evidence:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);const value=z.enum(['RESTOCK','DISPOSE']).parse(disposition);evidence=evidenceInput.parse(evidence);const payloadHash=hash(['return.disposition',id,version,value,evidence]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,true,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');
   const rows=await tx.$queryRaw<{id:string;productId:string;quantity:number;state:string}[]>`SELECT id,"productId",quantity,state FROM "ProtectedReturnStock" WHERE "caseId"=${id} ORDER BY "productId" FOR UPDATE`;
   if(!rows.length||rows.some(r=>r.state!=='QUARANTINED'))throw new Error('INVALID_TRANSITION');
   for(const row of rows){
    if(value==='RESTOCK')await tx.stock.update({where:{productId:row.productId},data:{onHand:{increment:row.quantity},version:{increment:1}}});
    await tx.$executeRaw`UPDATE "ProtectedReturnStock" SET state=${value==='RESTOCK'?'RESTOCKED':'DISPOSED'},version=version+1 WHERE id=${row.id}`;
   }
   await tx.$executeRaw`UPDATE "ProtectedCase" SET version=version+1 WHERE id=${id}`;
   const result={id,state:c.state,version:version+1};await append(tx,actorId,key,payloadHash,result,'STOCK_'+value,evidence);return result;
  });
 }
 async requestRefund(actorId:string,id:string,version:number,reason:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);reason=evidenceInput.parse(reason);const payloadHash=hash(['refund.authorize',id,version,reason]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,true,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(c.state==='RETURN_RECEIVED')throw new Error('RETURN_INSPECTION_REQUIRED');if(!['APPROVED','RETURN_ACCEPTED','NEEDS_FUNDING'].includes(c.state))throw new Error('INVALID_TRANSITION');
   const h=await header(tx,c.orderId),policy=protectionPolicy.parse(h.policySnapshot);
   const [payment]=await tx.$queryRaw<{id:string;kind:string;providerReference:string}[]>`SELECT e.id,t.kind,o."providerReference" FROM "PhysicalPaymentEvent" e JOIN "LedgerTransaction" t ON t."paymentEventId"=e.id JOIN "PhysicalOrder" o ON o.id=e."orderId" WHERE o.id=${c.orderId} AND e.outcome='success' AND t.kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE')`;
   if(!payment)throw new Error('VERIFIED_PAYMENT_REQUIRED');
   const allocations=await tx.$queryRaw<{allocationId:string;currency:string;gross:bigint;partner:bigint;platform:bigint}[]>`SELECT u."allocationId",a.currency,sum(u."amountMinor")::bigint AS gross,sum(u."partnerMinor")::bigint AS partner,sum(u."platformMinor")::bigint AS platform FROM "ProtectedCaseUnit" u JOIN "SellerAllocation" a ON a.id=u."allocationId" WHERE u."caseId"=${id} GROUP BY u."allocationId",a.currency ORDER BY u."allocationId"`;
   let funded=true;
   for(const a of allocations){
    if(payment.kind!=='PAYMENT_LATE'){
     const [held]=await tx.$queryRaw<{amount:bigint}[]>`SELECT ((SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "ProtectedCaseHold" WHERE "caseId"=${id} AND "allocationId"=${a.allocationId})+(SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "ProtectedRecoveryReceipt" WHERE "caseId"=${id} AND "allocationId"=${a.allocationId}))::bigint AS amount`;
     const missing=a.partner-held.amount,available=(await balances(tx,a.allocationId)).get('PARTNER_AVAILABLE')??0n,topup=missing<available?missing:available;
     if(topup>0n){
      const journal=await postLedgerTransaction(tx,{orderId:c.orderId,sourceKey:'case-topup:'+id+':'+key+':'+a.allocationId,currency:a.currency,kind:'HOLD_PLACED',paymentEventId:null},moveLiability({allocationId:a.allocationId,currency:a.currency,from:'PARTNER_AVAILABLE',to:'PARTNER_DISPUTED',amountMinor:topup.toString(),sourceBalanceMinor:available.toString()}));
      await tx.$executeRaw`INSERT INTO "ProtectedCaseHold" (id,"caseId","allocationId","sourceAccount","amountMinor","journalId") VALUES (${randomUUID()},${id},${a.allocationId},'PARTNER_AVAILABLE',${topup},${journal.id})`;
     }
    }
    const balance=await balances(tx,a.allocationId);
    if(payment.kind==='PAYMENT_LATE'){
     const [other]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum("amountMinor"::numeric),0)::bigint AS amount FROM "ProtectedRefundIntent" WHERE "allocationId"=${a.allocationId} AND state IN ('AUTHORIZED','REQUESTED','PROCESSING','RECONCILIATION_REQUIRED')`;
     if((balance.get('REFUND_HELD')??0n)-other.amount<a.gross)funded=false;
    }else {
     const [hold]=await tx.$queryRaw<{amount:bigint}[]>`SELECT ((SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "ProtectedCaseHold" WHERE "caseId"=${id} AND "allocationId"=${a.allocationId})+(SELECT COALESCE(sum("amountMinor"::numeric),0) FROM "ProtectedRecoveryReceipt" WHERE "caseId"=${id} AND "allocationId"=${a.allocationId}))::bigint AS amount`;
     if(hold.amount<a.partner||(balance.get('PARTNER_DISPUTED')??0n)<a.partner||(balance.get('PLATFORM_SHARE')??0n)<a.platform)funded=false;
    }
   }
   if(!funded){
    await tx.$executeRaw`UPDATE "ProtectedCase" SET state='NEEDS_FUNDING',version=version+1 WHERE id=${id}`;
    const result={id,state:'NEEDS_FUNDING',version:version+1};await append(tx,actorId,key,payloadHash,result,'REFUND_NEEDS_FUNDING',reason);return result;
   }
   const total=allocations.reduce((sum,a)=>sum+a.gross,0n);
   if(c.kind==='DISPUTE')await this.cancelUndispatched(tx,c,actorId);
   if(total===0n){await tx.$executeRaw`UPDATE "ProtectedCase" SET state='CLOSED_NO_REFUND',version=version+1 WHERE id=${id}`;const result={id,state:'CLOSED_NO_REFUND',version:version+1};await append(tx,actorId,key,payloadHash,result,'NO_TRANSFER_REQUIRED',reason);return result;}
   for(const a of allocations){
    if(a.gross===0n)continue;
    if(payment.kind!=='PAYMENT_LATE'){
     const entries=[...(a.partner>0n?[{allocationId:a.allocationId,currency:a.currency,account:'PARTNER_DISPUTED',direction:'DEBIT',amountMinor:a.partner.toString()}]:[]),...(a.platform>0n?[{allocationId:a.allocationId,currency:a.currency,account:'PLATFORM_SHARE',direction:'DEBIT',amountMinor:a.platform.toString()}]:[]),{allocationId:a.allocationId,currency:a.currency,account:'REFUND_HELD',direction:'CREDIT',amountMinor:a.gross.toString()}];
     await postLedgerTransaction(tx,{orderId:c.orderId,sourceKey:'refund-reserve:'+id+':'+a.allocationId,currency:a.currency,kind:'REFUND_RESERVED',paymentEventId:null},entries);
    }
    await tx.$executeRaw`INSERT INTO "ProtectedRefundIntent" (id,"caseId","orderId","allocationId","amountMinor",currency,"authorizedById","paymentEventId","providerReference",snapshot) VALUES (${randomUUID()},${id},${c.orderId},${a.allocationId},${a.gross},${a.currency},${actorId},${payment.id},${payment.providerReference},${JSON.stringify({refundTreatment:policy.refundTreatment,orderId:c.orderId,allocationId:a.allocationId,amountMinor:a.gross.toString(),currency:a.currency})}::jsonb)`;
   }
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state='REFUND_AUTHORIZED',version=version+1 WHERE id=${id}`;
   const result={id,state:'REFUND_AUTHORIZED',version:version+1};await append(tx,actorId,key,payloadHash,result,'REFUND_AUTHORIZED',reason);return result;
  });
 }
 private async cancelUndispatched(tx:Tx,c:Case,actorId:string){
  const units=await tx.$queryRaw<{lineId:string;ordinal:number;productId:string}[]>`SELECT u."lineId",u.ordinal,l."productId" FROM "ProtectedCaseUnit" u JOIN "SellerAllocationLine" l ON l.id=u."lineId" WHERE u."caseId"=${c.id} AND NOT EXISTS(SELECT 1 FROM "ProtectedUnitCancellation" x WHERE x."lineId"=u."lineId" AND x.ordinal=u.ordinal) AND NOT EXISTS(SELECT 1 FROM "FulfillmentUnit" fu JOIN "Fulfillment" f ON f.id=fu."fulfillmentId" WHERE fu."lineId"=u."lineId" AND fu.ordinal=u.ordinal AND f.state NOT IN ('TRACKING_SUBMITTED','CANCELED')) ORDER BY l."productId",u.ordinal`;
  for(const u of units)await tx.$executeRaw`INSERT INTO "ProtectedUnitCancellation" ("lineId",ordinal,"caseId") VALUES (${u.lineId},${u.ordinal},${c.id})`;
  const canceled=await tx.$queryRaw<{id:string;allocationId:string}[]>`UPDATE "Fulfillment" f SET state='CANCELED',version=version+1 WHERE f.state='TRACKING_SUBMITTED' AND EXISTS(SELECT 1 FROM "FulfillmentUnit" u JOIN "ProtectedUnitCancellation" x ON x."lineId"=u."lineId" AND x.ordinal=u.ordinal WHERE u."fulfillmentId"=f.id AND x."caseId"=${c.id}) RETURNING id,"allocationId"`;
  for(const f of canceled)await tx.$executeRaw`INSERT INTO "ProtectedEvent" (id,"orderId","allocationId","actorId",action,metadata) VALUES (${randomUUID()},${c.orderId},${f.allocationId},${actorId},'TRACKING_CANCELED_FOR_REFUND',${JSON.stringify({caseId:c.id,fulfillmentId:f.id})}::jsonb)`;
  for(const productId of [...new Set(units.map(u=>u.productId))]){
   const quantity=units.filter(u=>u.productId===productId).length,item=await tx.physicalOrderItem.findUniqueOrThrow({where:{orderId_productId:{orderId:c.orderId,productId}}});
   if(item.state==='COMMITTED')await tx.stock.update({where:{productId},data:{committed:{decrement:quantity},version:{increment:1}}});
   const [remaining]=await tx.$queryRaw<{quantity:number}[]>`SELECT (l.quantity-(SELECT count(*) FROM "ProtectedUnitCancellation" x WHERE x."lineId"=l.id))::int AS quantity FROM "SellerAllocationLine" l WHERE l."orderId"=${c.orderId} AND l."productId"=${productId}`;
   if(!remaining.quantity)await tx.physicalOrderItem.update({where:{orderId_productId:{orderId:c.orderId,productId}},data:{state:'RELEASED'}});
  }
  for(const allocationId of [...new Set(canceled.map(f=>f.allocationId))])await tx.$executeRaw`UPDATE "SellerAllocation" SET version=version+1 WHERE id=${allocationId}`;
 }
 private async open(actorId:string,orderId:string,input:unknown,reason:string,key:string,kind:'DISPUTE'|'RETURN',financeLate=false,unfulfilledId?:string):Promise<Result>{
  parameters(actorId,orderId,key);reason=reasonInput.parse(reason);const selected=(financeLate&&Array.isArray(input)&&!input.length?[]:selectionInput.parse(input)).sort((a,b)=>a.lineId<b.lineId?-1:1),payloadHash=hash([unfulfilledId?'UNFULFILLED_ALLOCATION_CASE':financeLate?'LATE_PAYMENT_CASE':kind,orderId,financeLate?unfulfilledId??null:selected,reason]);
  return this.client.$transaction(async tx=>{
   const h=await header(tx,orderId);await settlementScope(tx,actorId,h.partnerId,this.options.eliUserId,orderId,financeLate?'FINANCE':'BUYER');
   const prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(financeLate&&!selected.length)throw new Error('NO_UNCLAIMED_LINES');
   const [payment]=await tx.$queryRaw<{id:string;kind:string}[]>`SELECT id,kind FROM "LedgerTransaction" WHERE "orderId"=${orderId} AND kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE')`;
   if(!payment)throw new Error('VERIFIED_PAYMENT_REQUIRED');
   if(financeLate&&!unfulfilledId&&payment.kind!=='PAYMENT_LATE')throw new Error('LATE_PAYMENT_REQUIRED');
   if(unfulfilledId){const [a]=await tx.$queryRaw<{state:string}[]>`SELECT state FROM "SellerAllocation" WHERE id=${unfulfilledId} AND "orderId"=${orderId}`;if(!a||!['REJECTED','ACCEPTANCE_EXPIRED'].includes(a.state)||payment.kind!=='PAYMENT_VERIFIED')throw new Error('UNFULFILLED_ALLOCATION_REQUIRED');}
   const policy=protectionPolicy.parse(h.policySnapshot),units:Unit[]=[];
   for(const pick of selected){
    const [line]=await tx.$queryRaw<SourceLine[]>`SELECT l.*,a.currency FROM "SellerAllocationLine" l JOIN "SellerAllocation" a ON a.id=l."allocationId" WHERE l.id=${pick.lineId} AND l."orderId"=${orderId} FOR UPDATE OF l`;
    if(!line||unfulfilledId&&line.allocationId!==unfulfilledId)throw new Error('NOT_FOUND');
    const claimed=await tx.$queryRaw<{ordinal:number}[]>`SELECT u.ordinal FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=${line.id} AND c.state NOT IN ('REJECTED','WITHDRAWN')`;
    const unavailable=new Set(claimed.map(r=>r.ordinal));let deliveredOrdinals:Set<number>|undefined;
    if(kind==='RETURN'){
     const delivered=await tx.$queryRaw<{ordinal:number;deliveredAt:Date}[]>`SELECT u.ordinal,f."deliveredAt" FROM "FulfillmentUnit" u JOIN "Fulfillment" f ON f.id=u."fulfillmentId" WHERE u."lineId"=${line.id} AND f.state='DELIVERED' AND f."deliveredAt" IS NOT NULL`;
     if(!delivered.length)throw new Error('RETURN_DELIVERY_REQUIRED');deliveredOrdinals=new Set(delivered.filter(u=>+this.clock()-+u.deliveredAt<policy.returnWindowMs).map(u=>u.ordinal));if(!deliveredOrdinals.size)throw new Error('RETURN_WINDOW_EXPIRED');
    }
    const candidates=claimUnitAmounts({quantity:line.quantity,amountMinor:line.amountMinor.toString(),partnerMinor:line.partnerMinor.toString(),platformMinor:line.platformMinor.toString(),reserveMinor:line.reserveMinor.toString()}).filter(u=>(!deliveredOrdinals||deliveredOrdinals.has(u.ordinal))&&!unavailable.has(u.ordinal)).slice(0,pick.quantity);
    if(candidates.length!==pick.quantity)throw new Error('CLAIM_QUANTITY_EXCEEDED');
    units.push(...candidates.map(u=>({...u,lineId:line.id,allocationId:line.allocationId,productId:line.productId,currency:line.currency})));
   }
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "ProtectedCase" (id,"orderId","userId",kind,reason) VALUES (${id},${orderId},${h.userId},${kind},${reason})`;
   await tx.$executeRaw(Prisma.sql`INSERT INTO "ProtectedCaseUnit" ("caseId","orderId","lineId","allocationId",ordinal,"amountMinor","partnerMinor","platformMinor","reserveMinor") VALUES ${Prisma.join(units.map(u=>Prisma.sql`(${id},${orderId},${u.lineId},${u.allocationId},${u.ordinal},${BigInt(u.gross)},${BigInt(u.partner)},${BigInt(u.platform)},${BigInt(u.reserve)})`))}`);
   for(const allocationId of [...new Set(units.map(u=>u.allocationId))].sort()){
    const own=units.filter(u=>u.allocationId===allocationId),currency=own[0].currency,available=await balances(tx,allocationId);
    const reserve=own.reduce((sum,u)=>sum+BigInt(u.reserve),0n);let net=own.reduce((sum,u)=>sum+BigInt(u.partner)-BigInt(u.reserve),0n);
    for(const account of ['PARTNER_HELD','PARTNER_AVAILABLE','PARTNER_RESERVE'] as const){
     const desired=account==='PARTNER_RESERVE'?reserve:net,balance=available.get(account)??0n,value=desired<balance?desired:balance;
     if(value<=0n)continue;if(account!=='PARTNER_RESERVE')net-=value;
     const journal=await postLedgerTransaction(tx,{orderId,sourceKey:'case-hold:'+id+':'+allocationId+':'+account,currency,kind:'HOLD_PLACED',paymentEventId:null},moveLiability({allocationId,currency,from:account,to:'PARTNER_DISPUTED',amountMinor:value.toString(),sourceBalanceMinor:balance.toString()}));
     await tx.$executeRaw`INSERT INTO "ProtectedCaseHold" (id,"caseId","allocationId","sourceAccount","amountMinor","journalId") VALUES (${randomUUID()},${id},${allocationId},${account},${value},${journal.id})`;
    }
   }
   const result={id,state:'OPEN',version:1};await append(tx,actorId,key,payloadHash,result,unfulfilledId?'UNFULFILLED_ALLOCATION_CASE':financeLate?'LATE_PAYMENT_CASE':'OPEN',reason);return result;
  });
 }
 private async scoped(tx:Tx,actorId:string,id:string,finance:boolean,stock=false){
  const before=await identity(tx,id),h=await header(tx,before.orderId);await settlementScope(tx,actorId,h.partnerId,this.options.eliUserId,before.orderId,finance?'FINANCE':'BUYER',stock);
  await tx.$queryRaw`SELECT id FROM "ProtectedCase" WHERE id=${id} FOR UPDATE`;return identity(tx,id);
 }
 async decide(actorId:string,id:string,version:number,decision:unknown,reason:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);const value=z.enum(['APPROVE','REJECT']).parse(decision);reason=evidenceInput.parse(reason);const payloadHash=hash(['decide',id,version,value,reason]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(c.state!=='OPEN')throw new Error('INVALID_TRANSITION');
   const next=value==='REJECT'?'REJECTED':c.kind==='RETURN'?'RETURN_EXPECTED':'APPROVED';
   if(value==='REJECT')await this.releaseHolds(tx,c);
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state=${next},version=version+1 WHERE id=${id}`;
   const result={id,state:next,version:version+1};await append(tx,actorId,key,payloadHash,result,value,reason);return result;
  });
 }
 async confirmReturnedReceipt(actorId:string,id:string,version:number,evidence:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);evidence=evidenceInput.parse(evidence);const payloadHash=hash(['return.receipt',id,version,evidence]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,true,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(c.kind!=='RETURN'||!['RETURN_EXPECTED','RETURN_IN_TRANSIT'].includes(c.state))throw new Error('INVALID_TRANSITION');
   const products=await tx.$queryRaw<{productId:string;quantity:number}[]>`SELECT l."productId",count(*)::int AS quantity FROM "ProtectedCaseUnit" u JOIN "SellerAllocationLine" l ON l.id=u."lineId" WHERE u."caseId"=${id} GROUP BY l."productId" ORDER BY l."productId"`;
   for(const p of products)await tx.$executeRaw`INSERT INTO "ProtectedReturnStock" (id,"caseId","productId",quantity) VALUES (${randomUUID()},${id},${p.productId},${p.quantity})`;
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state='RETURN_RECEIVED',version=version+1 WHERE id=${id}`;
   const result={id,state:'RETURN_RECEIVED',version:version+1};await append(tx,actorId,key,payloadHash,result,'RETURN_RECEIVED',evidence);return result;
  });
 }
 async inspectReturn(actorId:string,id:string,version:number,decision:unknown,evidence:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);const value=z.enum(['ACCEPT','REJECT']).parse(decision);evidence=evidenceInput.parse(evidence);const payloadHash=hash(['return.inspection',id,version,value,evidence]);
  return this.client.$transaction(async tx=>{const c=await this.scoped(tx,actorId,id,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;if(c.version!==version)throw new Error('CONFLICT');if(c.kind!=='RETURN'||c.state!=='RETURN_RECEIVED')throw new Error('INVALID_TRANSITION');
   if(value==='REJECT')await this.releaseHolds(tx,c);const next=value==='ACCEPT'?'RETURN_ACCEPTED':'CLOSED_NO_REFUND';await tx.$executeRaw`UPDATE "ProtectedCase" SET state=${next},version=version+1 WHERE id=${id}`;const result={id,state:next,version:version+1};await append(tx,actorId,key,payloadHash,result,'RETURN_INSPECTION_'+value,evidence);return result;
  });
 }
 async read(actorId:string,id:string,asFinance=false){
  parameters(actorId,id);return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,asFinance);
   const lines=await tx.$queryRaw<{lineId:string;quantity:number;amountMinor:string}[]>`SELECT "lineId",count(*)::int AS quantity,sum("amountMinor")::text AS "amountMinor" FROM "ProtectedCaseUnit" WHERE "caseId"=${id} GROUP BY "lineId" ORDER BY "lineId"`;
   const events=await tx.$queryRaw<{action:string;evidence:string;createdAt:Date}[]>`SELECT action,evidence,"createdAt" FROM "ProtectedCaseEvent" WHERE "caseId"=${id} ORDER BY "createdAt",id LIMIT 100`;
   return {id,kind:c.kind,state:c.state,version:c.version,reason:c.reason,lines,events:events.map(e=>({...e,createdAt:e.createdAt.toISOString()}))};
  });
 }
}
