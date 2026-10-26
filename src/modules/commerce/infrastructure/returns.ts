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
 async requestRefund(actorId:string,id:string,version:number,reason:string,key:string):Promise<Result>{
  parameters(actorId,id,key,version);reason=evidenceInput.parse(reason);const payloadHash=hash(['refund.authorize',id,version,reason]);
  return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,true),prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(c.version!==version)throw new Error('CONFLICT');if(!['APPROVED','RETURN_RECEIVED','NEEDS_FUNDING'].includes(c.state))throw new Error('INVALID_TRANSITION');
   const h=await header(tx,c.orderId),policy=protectionPolicy.parse(h.policySnapshot);
   const [payment]=await tx.$queryRaw<{id:string;kind:string;providerReference:string}[]>`SELECT e.id,t.kind,o."providerReference" FROM "PhysicalPaymentEvent" e JOIN "LedgerTransaction" t ON t."paymentEventId"=e.id JOIN "PhysicalOrder" o ON o.id=e."orderId" WHERE o.id=${c.orderId} AND e.outcome='success' AND t.kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE')`;
   if(!payment)throw new Error('VERIFIED_PAYMENT_REQUIRED');
   const allocations=await tx.$queryRaw<{allocationId:string;currency:string;gross:bigint;partner:bigint;platform:bigint}[]>`SELECT u."allocationId",a.currency,sum(u."amountMinor")::bigint AS gross,sum(u."partnerMinor")::bigint AS partner,sum(u."platformMinor")::bigint AS platform FROM "ProtectedCaseUnit" u JOIN "SellerAllocation" a ON a.id=u."allocationId" WHERE u."caseId"=${id} GROUP BY u."allocationId",a.currency ORDER BY u."allocationId"`;
   let funded=true;
   for(const a of allocations){
    const balance=await balances(tx,a.allocationId);
    if(payment.kind==='PAYMENT_LATE'){
     const [other]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum("amountMinor"::numeric),0)::bigint AS amount FROM "ProtectedRefundIntent" WHERE "allocationId"=${a.allocationId} AND state IN ('AUTHORIZED','REQUESTED','PROCESSING','RECONCILIATION_REQUIRED')`;
     if((balance.get('REFUND_HELD')??0n)-other.amount<a.gross)funded=false;
    }else {
     const [hold]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum("amountMinor"::numeric),0)::bigint AS amount FROM "ProtectedCaseHold" WHERE "caseId"=${id} AND "allocationId"=${a.allocationId}`;
     if(hold.amount<a.partner||(balance.get('PARTNER_DISPUTED')??0n)<a.partner||(balance.get('PLATFORM_SHARE')??0n)<a.platform)funded=false;
    }
   }
   if(!funded){
    await tx.$executeRaw`UPDATE "ProtectedCase" SET state='NEEDS_FUNDING',version=version+1 WHERE id=${id}`;
    const result={id,state:'NEEDS_FUNDING',version:version+1};await append(tx,actorId,key,payloadHash,result,'REFUND_NEEDS_FUNDING',reason);return result;
   }
   const total=allocations.reduce((sum,a)=>sum+a.gross,0n);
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
 private async open(actorId:string,orderId:string,input:unknown,reason:string,key:string,kind:'DISPUTE'|'RETURN'):Promise<Result>{
  parameters(actorId,orderId,key);reason=reasonInput.parse(reason);const selected=selectionInput.parse(input).sort((a,b)=>a.lineId<b.lineId?-1:1),payloadHash=hash([kind,orderId,selected,reason]);
  return this.client.$transaction(async tx=>{
   const h=await header(tx,orderId);await settlementScope(tx,actorId,h.partnerId,this.options.eliUserId,orderId,'BUYER');
   const prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   const [payment]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "LedgerTransaction" WHERE "orderId"=${orderId} AND kind IN ('PAYMENT_VERIFIED','PAYMENT_LATE')`;
   if(!payment)throw new Error('VERIFIED_PAYMENT_REQUIRED');
   const policy=protectionPolicy.parse(h.policySnapshot),units:Unit[]=[];
   for(const pick of selected){
    const [line]=await tx.$queryRaw<SourceLine[]>`SELECT l.*,a.currency FROM "SellerAllocationLine" l JOIN "SellerAllocation" a ON a.id=l."allocationId" WHERE l.id=${pick.lineId} AND l."orderId"=${orderId} FOR UPDATE OF l`;
    if(!line)throw new Error('NOT_FOUND');
    const claimed=await tx.$queryRaw<{ordinal:number}[]>`SELECT u.ordinal FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=${line.id} AND c.state NOT IN ('REJECTED','WITHDRAWN')`;
    const unavailable=new Set(claimed.map(r=>r.ordinal));let cap=line.quantity;
    if(kind==='RETURN'){
     const [delivered]=await tx.$queryRaw<{quantity:number;deliveredAt:Date|null}[]>`SELECT COALESCE(sum(fl.quantity),0)::int AS quantity,max(f."deliveredAt") AS "deliveredAt" FROM "FulfillmentLine" fl JOIN "Fulfillment" f ON f.id=fl."fulfillmentId" WHERE fl."lineId"=${line.id} AND f.state='DELIVERED'`;
     cap=delivered.quantity;if(!cap||!delivered.deliveredAt)throw new Error('RETURN_DELIVERY_REQUIRED');
     if(+this.clock()-+delivered.deliveredAt>=policy.returnWindowMs)throw new Error('RETURN_WINDOW_EXPIRED');
    }
    const candidates=claimUnitAmounts({quantity:line.quantity,amountMinor:line.amountMinor.toString(),partnerMinor:line.partnerMinor.toString(),platformMinor:line.platformMinor.toString(),reserveMinor:line.reserveMinor.toString()}).filter(u=>u.ordinal<cap&&!unavailable.has(u.ordinal)).slice(0,pick.quantity);
    if(candidates.length!==pick.quantity)throw new Error('CLAIM_QUANTITY_EXCEEDED');
    units.push(...candidates.map(u=>({...u,lineId:line.id,allocationId:line.allocationId,productId:line.productId,currency:line.currency})));
   }
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "ProtectedCase" (id,"orderId","userId",kind,reason) VALUES (${id},${orderId},${actorId},${kind},${reason})`;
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
   const result={id,state:'OPEN',version:1};await append(tx,actorId,key,payloadHash,result,'OPEN',reason);return result;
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
   if(value==='REJECT'){
    const holds=await tx.$queryRaw<{id:string;allocationId:string;sourceAccount:'PARTNER_HELD'|'PARTNER_AVAILABLE'|'PARTNER_RESERVE';amountMinor:bigint;currency:string}[]>`SELECT h.*,a.currency FROM "ProtectedCaseHold" h JOIN "SellerAllocation" a ON a.id=h."allocationId" WHERE h."caseId"=${id} ORDER BY h."allocationId",h.id`;
    for(const h of holds){const balance=(await balances(tx,h.allocationId)).get('PARTNER_DISPUTED')??0n;await postLedgerTransaction(tx,{orderId:c.orderId,sourceKey:'case-release:'+id+':'+h.id,currency:h.currency,kind:'HOLD_RELEASED',paymentEventId:null},moveLiability({allocationId:h.allocationId,currency:h.currency,from:'PARTNER_DISPUTED',to:h.sourceAccount,amountMinor:h.amountMinor.toString(),sourceBalanceMinor:balance.toString()}));}
   }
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
 async read(actorId:string,id:string,asFinance=false){
  parameters(actorId,id);return this.client.$transaction(async tx=>{
   const c=await this.scoped(tx,actorId,id,asFinance);
   const lines=await tx.$queryRaw<{lineId:string;quantity:number;amountMinor:string}[]>`SELECT "lineId",count(*)::int AS quantity,sum("amountMinor")::text AS "amountMinor" FROM "ProtectedCaseUnit" WHERE "caseId"=${id} GROUP BY "lineId" ORDER BY "lineId"`;
   const events=await tx.$queryRaw<{action:string;evidence:string;createdAt:Date}[]>`SELECT action,evidence,"createdAt" FROM "ProtectedCaseEvent" WHERE "caseId"=${id} ORDER BY "createdAt",id LIMIT 100`;
   return {id,kind:c.kind,state:c.state,version:c.version,reason:c.reason,lines,events:events.map(e=>({...e,createdAt:e.createdAt.toISOString()}))};
  });
 }
}
