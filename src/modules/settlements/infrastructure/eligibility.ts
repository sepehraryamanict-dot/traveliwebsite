import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {partnerId,expectedVersionInput,requestKeyInput} from '../../partners/domain/validation';
import {canonicalJSON} from '../../partners/domain/publication';
import {assertEli} from '../../ratings/domain/editorial';
import {protectionPolicy} from '../domain/policy';
import {minor,amount} from '../domain/money';
import {payoutEligibility} from '../domain/eligibility';
import {moveLiability} from '../domain/ledger';
import {postLedgerTransaction} from './repository';
import {requireFinance} from './finance-authority';
import {unitEntitlements} from './unit-entitlements';

type Tx=Prisma.TransactionClient;
type Control={version:number;destinationId:string|null;qualificationId:string|null;coverageId:string|null};
type Profile={id:string;ownerId:string;state:string};
type Allocation={id:string;orderId:string;partnerId:string;version:number;currency:string;deliveredAt:Date|null;policyRevisionId:string;policySnapshot:unknown;scope:string};
type Qualification={id:string;partnerId:string;policyRevisionId:string;currency:string;scope:string;limitMinor:bigint;actorId:string;expiresAt:Date;version:number};
type Coverage={id:string;partnerId:string;policyRevisionId:string;currency:string;scope:string;amountMinor:bigint;source:string;expiresAt:Date;providerEventId:string;payloadHash:string};
const currency=z.string().regex(/^[A-Z]{3}$/),scope=z.enum(['TEST_ONLY','REAL']),positive=minor.refine(v=>BigInt(v)>0n),reason=z.string().trim().min(1).max(1000);
const destinationInput=z.object({scope,currency,providerRef:z.string().min(8).max(160).regex(/^[a-zA-Z0-9:_-]+$/),maskedLabel:z.string().trim().min(1).max(120)}).strict();
const qualificationInput=z.object({policyRevisionId:partnerId,limitMinor:positive,expiresAt:z.iso.datetime(),reason}).strict();
const fundingInput=z.object({eventId:partnerId,partnerId,policyRevisionId:partnerId,currency,amountMinor:positive,source:z.string().trim().min(1).max(120),expiresAt:z.iso.datetime(),occurredAt:z.iso.datetime(),outcome:z.literal('success')}).strict();
const digest=(x:unknown)=>createHash('sha256').update(canonicalJSON(x)).digest('hex');
export interface CoverageProofProvider {name:string;scope:'TEST_ONLY'|'REAL';verify(raw:string,signature:string):unknown;}
function testOnly(value:string){if(value==='REAL')throw new Error('REAL_PROVIDER_UNAVAILABLE');if(value!=='TEST_ONLY'||process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');}
function parameters(actorId:string,id:string,version:number,key:string){partnerId.parse(actorId);partnerId.parse(id);expectedVersionInput.parse(version);requestKeyInput.parse(key);}
async function control(tx:Tx,id:string,create=false):Promise<Control>{
 if(create)await tx.$executeRaw`INSERT INTO "SettlementControl" ("partnerId") VALUES (${id}) ON CONFLICT DO NOTHING`;
 const [row]=await tx.$queryRaw<Control[]>`SELECT version,"destinationId","qualificationId","coverageId" FROM "SettlementControl" WHERE "partnerId"=${id} FOR UPDATE`;
 return row??{version:0,destinationId:null,qualificationId:null,coverageId:null};
}
async function previous<T>(tx:Tx,actorId:string,key:string,payloadHash:string):Promise<T|null>{
 const [row]=await tx.$queryRaw<{payloadHash:string;result:T}[]>`SELECT "payloadHash",result FROM "SettlementAuthorityEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;
 if(!row)return null;if(row.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return row.result;
}
async function append(tx:Tx,actorId:string,partnerId:string,key:string,payloadHash:string,action:string,result:object){
 await tx.$executeRaw`INSERT INTO "SettlementAuthorityEvent" (id,"partnerId","actorId","requestKey","payloadHash",action,result) VALUES (${randomUUID()},${partnerId},${actorId},${key},${payloadHash},${action},${JSON.stringify(result)}::jsonb)`;
 await tx.auditEvent.create({data:{actorId,resourceId:partnerId,action:'settlements.authority.'+action.toLowerCase(),metadata:{}}});
}
export async function settlementAllocation(tx:Tx,id:string):Promise<Allocation>{
 const [row]=await tx.$queryRaw<Allocation[]>`SELECT a.*,p."policyRevisionId",p."policySnapshot",r.scope FROM "SellerAllocation" a JOIN "ProtectedOrder" p ON p."orderId"=a."orderId" JOIN "ProtectionPolicyRevision" r ON r.id=p."policyRevisionId" WHERE a.id=${id}`;
 if(!row)throw new Error('NOT_FOUND');return row;
}
/** Lock order shared with supplier fulfillment: all participant users, profiles,
 * settlement control, then parent receipt/allocation. No network while locked. */
export async function settlementScope(tx:Tx,actorId:string,partnerId:string,eliUserId:string|undefined,orderId?:string,access:boolean|'BUYER'|'FINANCE'=false,stockLocks=false){
 const profile=await tx.partnerProfile.findUnique({where:{id:partnerId},select:{id:true,ownerId:true,state:true}});if(!profile)throw new Error('NOT_FOUND');
 const participants=orderId?await tx.$queryRaw<{ownerId:string;partnerId:string;buyerId:string}[]>`SELECT p."ownerId",p.id AS "partnerId",o."userId" AS "buyerId" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN "PhysicalOrder" o ON o.id=a."orderId" WHERE a."orderId"=${orderId}`:[];
 const users=[...new Set([actorId,profile.ownerId,...(eliUserId?[eliUserId]:[]),...participants.flatMap(p=>[p.ownerId,p.buyerId])])].sort();
 await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(users)}) ORDER BY id FOR NO KEY UPDATE`);
 const actor=await tx.user.findUnique({where:{id:actorId}});if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
 if(access===true)assertEli(actorId,eliUserId);
 else if(access==='FINANCE')await requireFinance(tx,actorId,eliUserId);
 else if(access==='BUYER'){if(!participants.length||participants[0].buyerId!==actorId)throw new Error('NOT_FOUND');}
 else if(actorId!==profile.ownerId&&actorId!==eliUserId)throw new Error('NOT_FOUND');
 const partners=[...new Set([partnerId,...participants.map(p=>p.partnerId)])].sort();
 await tx.$queryRaw(Prisma.sql`SELECT id FROM "PartnerProfile" WHERE id IN (${Prisma.join(partners)}) ORDER BY id FOR UPDATE`);
 const current=await tx.partnerProfile.findUniqueOrThrow({where:{id:partnerId},select:{id:true,ownerId:true,state:true}});if(current.ownerId!==profile.ownerId)throw new Error('CONFLICT');
 const ctl=await control(tx,partnerId,access===true);
 if(stockLocks&&orderId){
  const ids=await tx.$queryRaw<{productId:string}[]>`SELECT "productId" FROM "PhysicalOrderItem" WHERE "orderId"=${orderId} ORDER BY "productId"`;
  if(ids.length){await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(ids.map(r=>r.productId))}) ORDER BY id FOR UPDATE`);await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(ids.map(r=>r.productId))}) ORDER BY "productId" FOR UPDATE`);}
 }
 if(orderId){await tx.$queryRaw`SELECT id FROM "PhysicalOrder" WHERE id=${orderId} FOR UPDATE`;}
 return {profile:current,control:ctl};
}
async function activePartner(tx:Tx,p:Profile){const owner=await tx.user.findUnique({where:{id:p.ownerId}});if(p.state!=='PUBLISHED'||!owner||owner.deletedAt)throw new Error('PARTNER_UNAVAILABLE');}
async function policy(tx:Tx,id:string){
 const [row]=await tx.$queryRaw<{scope:string;definition:unknown;state:string}[]>`SELECT scope,definition,state FROM "ProtectionPolicyRevision" WHERE id=${id} FOR SHARE`;
 if(!row||row.state!=='ACTIVE')throw new Error('ACTIVE_POLICY_REQUIRED');testOnly(row.scope);return {...row,definition:protectionPolicy.parse(row.definition)};
}
export async function settlementFacts(tx:Tx,a:Allocation,p:Profile,ctl:Control,eliUserId:string|undefined,now:Date,requestedMinor:string,reuseReserved=false,ownInflightMinor='0'){
 const sums=await tx.$queryRaw<{account:string;balance:bigint}[]>`SELECT account,COALESCE(sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END),0)::bigint AS balance FROM "LedgerEntry" WHERE "allocationId"=${a.id} GROUP BY account`;
 const balance=(name:string)=>((sums.find(r=>r.account===name)?.balance??0n)+(name==='PARTNER_AVAILABLE'?amount(ownInflightMinor):0n)).toString();
 const [destination]=await tx.$queryRaw<{id:string;currency:string;scope:string}[]>`SELECT id,currency,scope FROM "SettlementDestinationRevision" WHERE id=${ctl.destinationId} AND "partnerId"=${a.partnerId}`;
 const [q]=await tx.$queryRaw<Qualification[]>`SELECT * FROM "SettlementQualificationRevision" WHERE id=${ctl.qualificationId} AND "partnerId"=${a.partnerId} AND "policyRevisionId"=${a.policyRevisionId}`;
 const [c]=await tx.$queryRaw<Coverage[]>`SELECT * FROM "SettlementCoverageReceipt" WHERE id=${ctl.coverageId} AND "partnerId"=${a.partnerId} AND "policyRevisionId"=${a.policyRevisionId}`;
 const [used]=await tx.$queryRaw<{qualified:bigint;covered:bigint}[]>`SELECT COALESCE(sum("committedMinor"::numeric),0)::bigint AS qualified,COALESCE(sum("committedMinor"::numeric) FILTER(WHERE "coverageId"=${c?.id??null}),0)::bigint AS covered FROM "SettlementRiskOutstanding" WHERE "partnerId"=${a.partnerId} AND currency=${a.currency} AND state IN ('ACTIVE','CONSUMED')`;
 const [own]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum("reusableMinor"::numeric),0)::bigint AS amount FROM "SettlementRiskOutstanding" WHERE "allocationId"=${a.id} AND "qualificationId"=${q?.id??null} AND "coverageId"=${c?.id??null} AND state='ACTIVE'`;
 // Reading an already-reserved available obligation must not reserve twice.
 // A NEW held→available release never receives this offset, even on the same order.
 const spendable=balance('PARTNER_AVAILABLE');
 const reusable=reuseReserved?[amount(requestedMinor),amount(spendable),own.amount].reduce((a,b)=>a<b?a:b):0n;
 const [payment]=await tx.$queryRaw<{id:string}[]>`SELECT t.id FROM "LedgerTransaction" t JOIN "PhysicalPaymentEvent" e ON e.id=t."paymentEventId" AND e."orderId"=t."orderId" WHERE t."orderId"=${a.orderId} AND t.kind='PAYMENT_VERIFIED' AND e.outcome='success'`;
 const [dispatch]=await tx.$queryRaw<{at:Date|null}[]>`SELECT min(e."occurredAt") AS at FROM "FulfillmentEvent" e JOIN "Fulfillment" f ON f.id=e."fulfillmentId" WHERE f."allocationId"=${a.id} AND e.kind='CARRIER_ACCEPTED'`;
 const owner=await tx.user.findUnique({where:{id:p.ownerId}}),approver=q?await tx.user.findUnique({where:{id:q.actorId}}):null;
 const definition=protectionPolicy.parse(a.policySnapshot),units=await unitEntitlements(tx,a.id,definition,now);
 const [paid]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum(e."amountMinor"::numeric),0)::bigint AS amount FROM "LedgerEntry" e JOIN "LedgerTransaction" j ON j.id=e."transactionId" WHERE e."allocationId"=${a.id} AND j.kind='PAYOUT_SUCCEEDED' AND e.account='FUNDS' AND e.direction='CREDIT'`;
 const taken=amount(balance('PARTNER_AVAILABLE'))-amount(ownInflightMinor)+amount(balance('PARTNER_INFLIGHT'))+paid.amount,additional=reuseReserved?(amount(requestedMinor)>amount(balance('PARTNER_AVAILABLE'))?amount(requestedMinor)-amount(balance('PARTNER_AVAILABLE')):0n):amount(requestedMinor),normalReady=units.normal>=taken+additional,entitled=normalReady?units.normal:definition.earlyPayout?units.early:units.normal;
 const heldCap=entitled>taken?entitled-taken:0n,otherUsed=taken-amount(balance('PARTNER_AVAILABLE')),availableCap=entitled>otherUsed?entitled-otherUsed:0n;
 const min=(a:bigint,b:bigint)=>(a<b?a:b).toString();
 const decision=payoutEligibility({allocationId:a.id,partnerId:a.partnerId,currency:a.currency,scope:a.scope,requestedMinor,heldMinor:min(amount(balance('PARTNER_HELD')),heldCap),availableMinor:min(amount(balance('PARTNER_AVAILABLE')),availableCap),paymentVerified:!!payment,partnerActive:p.state==='PUBLISHED',ownerActive:!!owner&&!owner.deletedAt,destination:destination&&destination.currency===a.currency&&destination.scope===a.scope?{partnerId:a.partnerId,revisionId:destination.id,active:true}:null,carrierAcceptedAt:dispatch.at?.toISOString()??null,deliveredAt:normalReady?units.normalNewest?.toISOString()??null:definition.earlyPayout?null:a.deliveredAt?.toISOString()??null,qualification:q?{id:q.id,version:q.version,partnerId:q.partnerId,currency:q.currency,approvedById:q.actorId,approverActive:!!approver&&!approver.deletedAt,active:q.scope===a.scope,expiresAt:q.expiresAt.toISOString(),limitMinor:q.limitMinor.toString(),committedMinor:(used.qualified-reusable).toString()}:null,coverage:c?{id:c.id,revisionId:c.id,partnerId:c.partnerId,currency:c.currency,scope:c.scope,proofId:c.providerEventId,fundedMinor:c.amountMinor.toString(),committedMinor:(used.covered-reusable).toString(),active:true,expiresAt:c.expiresAt.toISOString(),source:c.source}:null},a.policySnapshot,{now:now.toISOString(),production:process.env.NODE_ENV==='production',eliUserId});
 return {decision,heldMinor:balance('PARTNER_HELD'),qualification:q,coverage:c,destinationId:destination?.id??null};
}
const allocation=settlementAllocation;
const facts=settlementFacts;
/** Authoritative server-only boundary; does not accept eligibility facts from clients. */
export class SettlementEligibility {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date}={}) {this.clock=options.clock??(()=>new Date());}
 private async updateRiskState(tx:Tx,id:string){
  await tx.$executeRaw`UPDATE "SettlementRiskReservation" r SET state=CASE WHEN (SELECT COALESCE(sum("amountMinor"),0) FROM "SettlementRiskAdjustment" WHERE "reservationId"=r.id)<r."amountMinor" THEN 'ACTIVE' WHEN EXISTS(SELECT 1 FROM "SettlementRiskAdjustment" WHERE "reservationId"=r.id AND kind='CONSUMED') THEN 'CONSUMED' ELSE 'RELEASED' END,version=version+1 WHERE r.id=${id}`;
 }
 async reconcileRisk(actorId:string,id:string,evidence:string,key:string){
  partnerId.parse(actorId);partnerId.parse(id);requestKeyInput.parse(key);evidence=reason.parse(evidence);const hash=digest(['risk.reconcile',id,evidence]);
  return this.client.$transaction(async tx=>{
   const a=await allocation(tx,id);await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId,true);const replay=await previous<{releasedMinor:string}>(tx,actorId,key,hash);if(replay)return replay;testOnly(a.scope);
   const sums=await tx.$queryRaw<{account:string;balance:bigint}[]>`SELECT account,sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END)::bigint AS balance FROM "LedgerEntry" WHERE "allocationId"=${id} GROUP BY account`,value=(account:string)=>sums.find(r=>r.account===account)?.balance??0n;
   if(value('PARTNER_INFLIGHT')>0n)throw new Error('PAYOUT_RECONCILIATION_REQUIRED');if(value('RECOVERY_RECEIVABLE')<0n)throw new Error('RECOVERY_DEBT_OPEN');
   const [paid]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum(e."amountMinor"::numeric),0)::bigint AS amount FROM "LedgerEntry" e JOIN "LedgerTransaction" j ON j.id=e."transactionId" WHERE e."allocationId"=${id} AND j.kind='PAYOUT_SUCCEEDED' AND e.account='FUNDS' AND e.direction='CREDIT'`;
   const units=await unitEntitlements(tx,id,protectionPolicy.parse(a.policySnapshot),this.clock()),exposure=value('PARTNER_AVAILABLE')+paid.amount,target=exposure>units.riskMatureMinor?exposure-units.riskMatureMinor:0n;
   const reservations=await tx.$queryRaw<{id:string;reusableMinor:bigint}[]>`SELECT id,"reusableMinor" FROM "SettlementRiskOutstanding" WHERE "allocationId"=${id} AND state='ACTIVE' AND "reusableMinor">0 ORDER BY "createdAt",id`,active=reservations.reduce((sum,r)=>sum+r.reusableMinor,0n),release=active>target?active-target:0n;let remaining=release;
   for(const r of reservations){if(!remaining)break;const amount=r.reusableMinor<remaining?r.reusableMinor:remaining;await tx.$executeRaw`INSERT INTO "SettlementRiskAdjustment" (id,"reservationId",kind,"amountMinor","actorId",evidence) VALUES (${randomUUID()},${r.id},'RELEASED',${amount},${actorId},${evidence})`;await this.updateRiskState(tx,r.id);remaining-=amount;}
   const result={releasedMinor:release.toString()};await append(tx,actorId,a.partnerId,key,hash,'RISK_RECONCILED',result);return result;
  });
 }
 async recordRiskConsumption(actorId:string,provider:CoverageProofProvider,raw:string,signature:string,key:string){
  partnerId.parse(actorId);requestKeyInput.parse(key);testOnly(provider.scope);z.string().min(2).max(120).regex(/^[a-zA-Z0-9_-]+$/).parse(provider.name);if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_PROOF');
  const proof=z.object({eventId:partnerId,reservationId:partnerId,coverageId:partnerId,recoveryReceiptId:partnerId,amountMinor:positive,currency,outcome:z.literal('success')}).strict().parse(provider.verify(raw,signature)),payloadHash=digest([provider.name,proof]);
  return this.client.$transaction(async tx=>{
   const [r]=await tx.$queryRaw<{id:string;allocationId:string;coverageId:string;currency:string;reusableMinor:bigint}[]>`SELECT * FROM "SettlementRiskOutstanding" WHERE id=${proof.reservationId}`;if(!r)throw new Error('NOT_FOUND');const a=await allocation(tx,r.allocationId);await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId,true);testOnly(a.scope);
   const replay=await previous<{consumedMinor:string}>(tx,actorId,key,payloadHash);if(replay)return replay;
   const [prior]=await tx.$queryRaw<{payloadHash:string;amountMinor:bigint}[]>`SELECT "payloadHash","amountMinor" FROM "SettlementRiskConsumptionProof" WHERE provider=${provider.name} AND "eventId"=${proof.eventId}`;if(prior){if(prior.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return {consumedMinor:prior.amountMinor.toString()};}
   const [current]=await tx.$queryRaw<{reusableMinor:bigint}[]>`SELECT "reusableMinor" FROM "SettlementRiskOutstanding" WHERE id=${r.id}`,[receipt]=await tx.$queryRaw<{allocationId:string;currency:string;source:string;provider:string}[]>`SELECT "allocationId",currency,source,provider FROM "ProtectedRecoveryReceipt" WHERE id=${proof.recoveryReceiptId} FOR UPDATE`,[coverage]=await tx.$queryRaw<{provider:string;source:string}[]>`SELECT provider,source FROM "SettlementCoverageReceipt" WHERE id=${r.coverageId}`;
   if(!receipt||!coverage||r.coverageId!==proof.coverageId||r.currency!==proof.currency||receipt.currency!==r.currency||receipt.allocationId!==a.id||receipt.provider!==provider.name||coverage.provider!==provider.name||receipt.source!==coverage.source||BigInt(proof.amountMinor)>current.reusableMinor)throw new Error('RISK_CONSUMPTION_MISMATCH');
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "SettlementRiskConsumptionProof" (id,"reservationId","recoveryReceiptId",provider,"eventId","payloadHash","amountMinor",currency) VALUES (${id},${r.id},${proof.recoveryReceiptId},${provider.name},${proof.eventId},${payloadHash},${BigInt(proof.amountMinor)},${proof.currency})`;
   await tx.$executeRaw`INSERT INTO "SettlementRiskAdjustment" (id,"reservationId",kind,"amountMinor","actorId",evidence,"consumptionId") VALUES (${randomUUID()},${r.id},'CONSUMED',${BigInt(proof.amountMinor)},${actorId},'Provider-verified consumption against funded recovery receipt',${id})`;await this.updateRiskState(tx,r.id);
   const result={consumedMinor:proof.amountMinor};await append(tx,actorId,a.partnerId,key,payloadHash,'RISK_CONSUMED',result);return result;
  });
 }
 async releaseReserve(actorId:string,id:string,version:number,requestedMinor:string,evidence:string,key:string){
  parameters(actorId,id,version,key);positive.parse(requestedMinor);evidence=reason.parse(evidence);const hash=digest(['reserve.release',id,version,requestedMinor,evidence]);
  return this.client.$transaction(async tx=>{
   const initial=await allocation(tx,id);await settlementScope(tx,actorId,initial.partnerId,this.options.eliUserId,initial.orderId,true);const replay=await previous<{version:number;amountMinor:string}>(tx,actorId,key,hash);if(replay)return replay;
   const a=await allocation(tx,id);if(a.version!==version)throw new Error('CONFLICT');testOnly(a.scope);const definition=protectionPolicy.parse(a.policySnapshot);
   const [pending]=await tx.$queryRaw<{blocked:boolean}[]>`SELECT EXISTS(SELECT 1 FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."allocationId"=${id} AND c.state NOT IN ('REJECTED','WITHDRAWN','CLOSED_NO_REFUND','REFUNDED')) AS blocked`;
   const sums=await tx.$queryRaw<{account:string;balance:bigint}[]>`SELECT account,sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END)::bigint AS balance FROM "LedgerEntry" WHERE "allocationId"=${id} GROUP BY account`;
   if(pending.blocked||(sums.find(r=>r.account==='PARTNER_INFLIGHT')?.balance??0n)>0n||(sums.find(r=>r.account==='RECOVERY_RECEIVABLE')?.balance??0n)<0n)throw new Error('RESERVE_BLOCKED');
   const units=await unitEntitlements(tx,id,definition,this.clock()),mature=units.reserves.reduce((sum,u)=>sum+u.remaining,0n),requested=amount(requestedMinor),balance=sums.find(r=>r.account==='PARTNER_RESERVE')?.balance??0n;if(requested>mature)throw new Error('RESERVE_NOT_MATURE');
   const journal=await postLedgerTransaction(tx,{orderId:a.orderId,sourceKey:'reserve-release:'+key,currency:a.currency,kind:'RESERVE_RELEASED',paymentEventId:null},moveLiability({allocationId:id,currency:a.currency,from:'PARTNER_RESERVE',to:'PARTNER_AVAILABLE',amountMinor:requestedMinor,sourceBalanceMinor:balance.toString()}));
   let remaining=requested;for(const u of units.reserves){if(!remaining)break;const value=u.remaining<remaining?u.remaining:remaining;await tx.$executeRaw`INSERT INTO "SettlementReserveReleaseUnit" ("journalId","lineId",ordinal,"amountMinor") VALUES (${journal.id},${u.lineId},${u.ordinal},${value})`;remaining-=value;}
   await tx.$executeRaw`UPDATE "SellerAllocation" SET version=version+1 WHERE id=${id}`;const result={version:version+1,amountMinor:requestedMinor,evidence};await append(tx,actorId,a.partnerId,key,hash,'RESERVE_RELEASED',result);return result;
  });
 }
 async setDestination(actorId:string,partnerId:string,version:number,input:unknown,key:string){
  parameters(actorId,partnerId,version,key);const value=destinationInput.parse(input);testOnly(value.scope);
  if(!value.providerRef.startsWith('TEST_ONLY-'))throw new Error('TEST_DESTINATION_REQUIRED');
  const hash=digest(['destination',partnerId,version,value]);
  return this.client.$transaction(async tx=>{
   const {profile,control:ctl}=await settlementScope(tx,actorId,partnerId,this.options.eliUserId,undefined,true);await activePartner(tx,profile);
   const replay=await previous<{id:string;version:number}>(tx,actorId,key,hash);if(replay)return replay;if(ctl.version!==version)throw new Error('CONFLICT');
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "SettlementDestinationRevision" (id,"partnerId",scope,currency,"providerRef","maskedLabel","actorId") VALUES (${id},${partnerId},${value.scope},${value.currency},${value.providerRef},${value.maskedLabel},${actorId})`;
   await tx.$executeRaw`UPDATE "SettlementControl" SET "destinationId"=${id},version=version+1 WHERE "partnerId"=${partnerId}`;
   const result={id,version:version+1};await append(tx,actorId,partnerId,key,hash,'DESTINATION',result);return result;
  });
 }
 async qualify(actorId:string,partnerId:string,version:number,input:unknown,key:string){
  parameters(actorId,partnerId,version,key);const value=qualificationInput.parse(input),hash=digest(['qualification',partnerId,version,value]);
  return this.client.$transaction(async tx=>{
   const {profile,control:ctl}=await settlementScope(tx,actorId,partnerId,this.options.eliUserId,undefined,true);await activePartner(tx,profile);const p=await policy(tx,value.policyRevisionId);
   const replay=await previous<{id:string;version:number}>(tx,actorId,key,hash);if(replay)return replay;if(ctl.version!==version)throw new Error('CONFLICT');
   if(Date.parse(value.expiresAt)<=+this.clock())throw new Error('INVALID_EXPIRY');
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "SettlementQualificationRevision" (id,"partnerId","policyRevisionId",scope,currency,"limitMinor","expiresAt","actorId",reason,version) VALUES (${id},${partnerId},${value.policyRevisionId},${p.scope},${p.definition.currency},${BigInt(value.limitMinor)},(${new Date(value.expiresAt)}::timestamptz AT TIME ZONE 'UTC'),${actorId},${value.reason},${version+1})`;
   await tx.$executeRaw`UPDATE "SettlementControl" SET "qualificationId"=${id},version=version+1 WHERE "partnerId"=${partnerId}`;
   const result={id,version:version+1};await append(tx,actorId,partnerId,key,hash,'QUALIFY',result);return result;
  });
 }
 async recordCoverage(actorId:string,provider:CoverageProofProvider,raw:string,signature:string,key:string){
  partnerId.parse(actorId);requestKeyInput.parse(key);testOnly(provider.scope);z.string().min(2).max(120).regex(/^[a-zA-Z0-9_-]+$/).parse(provider.name);
  if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_EVIDENCE');
  const value=fundingInput.parse(provider.verify(raw,signature)),payloadHash=createHash('sha256').update(raw).digest('hex'),hash=digest(['coverage',provider.name,payloadHash]);
  return this.client.$transaction(async tx=>{
   const {profile}=await settlementScope(tx,actorId,value.partnerId,this.options.eliUserId,undefined,true);await activePartner(tx,profile);const p=await policy(tx,value.policyRevisionId);
   if(p.scope!==provider.scope||p.definition.currency!==value.currency||p.definition.recoverySource!==value.source)throw new Error('COVERAGE_BINDING_MISMATCH');
   const replay=await previous<{id:string}>(tx,actorId,key,hash);if(replay)return replay;
   const [existing]=await tx.$queryRaw<{id:string;payloadHash:string}[]>`SELECT id,"payloadHash" FROM "SettlementCoverageReceipt" WHERE provider=${provider.name} AND "providerEventId"=${value.eventId}`;
   if(existing){if(existing.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return {id:existing.id};}
   const now=this.clock();if(Date.parse(value.occurredAt)>+now||Date.parse(value.expiresAt)<=+now)throw new Error('INVALID_EVIDENCE_TIME');
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "SettlementCoverageReceipt" (id,"partnerId","policyRevisionId",scope,currency,"amountMinor","expiresAt",provider,"providerEventId","payloadHash",source,"actorId") VALUES (${id},${value.partnerId},${value.policyRevisionId},${provider.scope},${value.currency},${BigInt(value.amountMinor)},(${new Date(value.expiresAt)}::timestamptz AT TIME ZONE 'UTC'),${provider.name},${value.eventId},${payloadHash},${value.source},${actorId})`;
   await tx.$executeRaw`UPDATE "SettlementControl" SET "coverageId"=${id},version=version+1 WHERE "partnerId"=${value.partnerId}`;
   const result={id};await append(tx,actorId,value.partnerId,key,hash,'COVERAGE_FUNDED',result);return result;
  });
 }
 async read(actorId:string,id:string,requestedMinor:string){
  partnerId.parse(actorId);partnerId.parse(id);positive.parse(requestedMinor);
  return this.client.$transaction(async tx=>{const a=await allocation(tx,id),{profile,control:ctl}=await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId);const current=await allocation(tx,id);return (await facts(tx,current,profile,ctl,this.options.eliUserId,this.clock(),requestedMinor,true)).decision;});
 }
 async releaseAvailable(actorId:string,id:string,version:number,requestedMinor:string,key:string){
  parameters(actorId,id,version,key);positive.parse(requestedMinor);const hash=digest(['available.release',id,version,requestedMinor]);
  return this.client.$transaction(async tx=>{
   const initial=await allocation(tx,id),{profile,control:ctl}=await settlementScope(tx,actorId,initial.partnerId,this.options.eliUserId,initial.orderId,true);
   const replay=await previous<{version:number;amountMinor:string}>(tx,actorId,key,hash);if(replay)return replay;
   const a=await allocation(tx,id);if(a.version!==version)throw new Error('CONFLICT');
   const evidence=await facts(tx,a,profile,ctl,this.options.eliUserId,this.clock(),requestedMinor);
   if(!evidence.decision.eligible)throw new Error(evidence.decision.blockers.join(','));if(amount(requestedMinor)>amount(evidence.heldMinor))throw new Error('INSUFFICIENT_HELD');
   const journal=await postLedgerTransaction(tx,{orderId:a.orderId,sourceKey:'available:'+key,currency:a.currency,kind:'AVAILABLE_RELEASED',paymentEventId:null},moveLiability({allocationId:id,currency:a.currency,from:'PARTNER_HELD',to:'PARTNER_AVAILABLE',amountMinor:requestedMinor,sourceBalanceMinor:evidence.heldMinor}));
   if(evidence.decision.route==='EARLY')await tx.$executeRaw`INSERT INTO "SettlementRiskReservation" (id,"partnerId","allocationId","qualificationId","coverageId","journalId",currency,"amountMinor") VALUES (${randomUUID()},${a.partnerId},${id},${evidence.qualification!.id},${evidence.coverage!.id},${journal.id},${a.currency},${BigInt(requestedMinor)})`;
   await tx.$executeRaw`UPDATE "SellerAllocation" SET version=version+1,"updatedAt"=(${this.clock()}::timestamptz AT TIME ZONE 'UTC') WHERE id=${id}`;
   const result={version:version+1,amountMinor:requestedMinor};await append(tx,actorId,a.partnerId,key,hash,'AVAILABLE_RELEASED',result);return result;
  });
 }
}
