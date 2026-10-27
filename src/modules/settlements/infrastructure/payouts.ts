import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {partnerId,requestKeyInput,expectedVersionInput} from '../../partners/domain/validation';
import {canonicalJSON} from '../../partners/domain/publication';
import {minor} from '../domain/money';
import {settlementAllocation,settlementFacts,settlementScope} from './eligibility';
import {settlementProofLocks} from './refund-transfers';
import {postLedgerTransaction} from './repository';
export type PayoutRequest={jobId:string;amountMinor:string;currency:string;destinationReference:string};
export interface PayoutProvider {name:string;scope:'TEST_ONLY'|'REAL';request(c:PayoutRequest):Promise<{raw:string;signature:string}|null>;lookup(c:PayoutRequest):Promise<{raw:string;signature:string}|null>;verify(raw:string,signature:string):unknown;}
type Tx=Prisma.TransactionClient;
type Payout={id:string;allocationId:string;destinationId:string;controlVersion:number;amountMinor:bigint;currency:string;provider:string;state:string;version:number;attempts:number;leaseToken:string|null;leaseUntil:Date|null;nextAttemptAt:Date};
const sha=(s:string)=>createHash('sha256').update(s).digest('hex'),digest=(v:unknown)=>sha(canonicalJSON(v));
const proofInput=z.object({jobId:partnerId,eventId:partnerId,amountMinor:minor.refine(v=>BigInt(v)>0n),currency:z.string().regex(/^[A-Z]{3}$/),destinationHash:z.string().regex(/^[a-f0-9]{64}$/),outcome:z.enum(['PROCESSING','SUCCEEDED','FAILED','NOT_FOUND'])}).strict();
function gate(scope:string,name:string){if(scope==='REAL')throw new Error('REAL_PROVIDER_UNAVAILABLE');if(scope!=='TEST_ONLY'||process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');z.string().min(2).max(120).regex(/^[a-zA-Z0-9_-]+$/).parse(name);}
async function payout(tx:Pick<Tx,'$queryRaw'>,id:string,lock=false){const [row]=await tx.$queryRaw<Payout[]>(Prisma.sql`SELECT * FROM "SellerPayout" WHERE id=${id} ${lock?Prisma.sql`FOR UPDATE`:Prisma.empty}`);if(!row)throw new Error('NOT_FOUND');return row;}
async function prior(tx:Tx,actorId:string,key:string,hash:string){const [row]=await tx.$queryRaw<{payloadHash:string;result:{id:string;state:string;version:number}}[]>`SELECT "payloadHash",result FROM "SettlementAuthorityEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;if(!row)return null;if(row.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return row.result;}
async function event(tx:Tx,partnerId:string,actorId:string,key:string,hash:string,action:string,result:object){await tx.$executeRaw`INSERT INTO "SettlementAuthorityEvent" (id,"partnerId","actorId","requestKey","payloadHash",action,result) VALUES (${randomUUID()},${partnerId},${actorId},${key},${hash},${action},${JSON.stringify(result)}::jsonb)`;}
async function blockedByClaim(tx:Tx,id:string){const [r]=await tx.$queryRaw<{exists:boolean}[]>`SELECT EXISTS(SELECT 1 FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."allocationId"=${id} AND c.state NOT IN ('REJECTED','WITHDRAWN','REFUNDED','CLOSED_NO_REFUND')) AS exists`;return r.exists;}
async function balance(tx:Tx,id:string,account:string){const [r]=await tx.$queryRaw<{amount:bigint}[]>`SELECT COALESCE(sum(CASE direction WHEN 'CREDIT' THEN "amountMinor"::numeric ELSE -"amountMinor"::numeric END),0)::bigint AS amount FROM "LedgerEntry" WHERE "allocationId"=${id} AND account=${account}`;return r.amount;}
/** Candidate, Eli approval and actual provider result are separate contracts.
 * No transaction remains open during a provider request or lookup. */
export class SellerPayouts {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;providerName:string;clock?:()=>Date}){this.clock=options.clock??(()=>new Date());}
 async createCandidate(actorId:string,allocationId:string,amountMinor:string,key:string){
  partnerId.parse(actorId);partnerId.parse(allocationId);requestKeyInput.parse(key);minor.refine(v=>BigInt(v)>0n).parse(amountMinor);gate('TEST_ONLY',this.options.providerName);const hash=digest(['payout.candidate',allocationId,amountMinor]);
  return this.client.$transaction(async tx=>{
   const a=await settlementAllocation(tx,allocationId),{profile,control}=await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId),replay=await prior(tx,actorId,key,hash);if(replay)return replay;
   gate(a.scope,this.options.providerName);const facts=await settlementFacts(tx,a,profile,control,this.options.eliUserId,this.clock(),amountMinor,true);
   if(!facts.decision.eligible)throw new Error(facts.decision.blockers.join(','));if(await blockedByClaim(tx,a.id))throw new Error('OPEN_CLAIM');if(await balance(tx,a.id,'PARTNER_AVAILABLE')<BigInt(amountMinor))throw new Error('AVAILABLE_RELEASE_REQUIRED');
   const id=randomUUID();await tx.$executeRaw`INSERT INTO "SellerPayout" (id,"allocationId","destinationId","controlVersion","amountMinor",currency,provider,snapshot,"createdById","nextAttemptAt") VALUES (${id},${a.id},${control.destinationId},${control.version},${BigInt(amountMinor)},${a.currency},${this.options.providerName},${JSON.stringify({policyRevisionId:a.policyRevisionId,qualificationId:control.qualificationId,coverageId:control.coverageId,route:facts.decision.route})}::jsonb,${actorId},(${this.clock()}::timestamptz AT TIME ZONE 'UTC'))`;
   const result={id,state:'CANDIDATE',version:1};await event(tx,a.partnerId,actorId,key,hash,'PAYOUT_CANDIDATE',result);return result;
  });
 }
 async approve(actorId:string,id:string,version:number,reason:string,key:string){
  partnerId.parse(actorId);partnerId.parse(id);requestKeyInput.parse(key);expectedVersionInput.parse(version);reason=z.string().trim().min(5).max(1000).parse(reason);gate('TEST_ONLY',this.options.providerName);const hash=digest(['payout.approve',id,version,reason]);
  return this.client.$transaction(async tx=>{
   const identity=await payout(tx,id),a=await settlementAllocation(tx,identity.allocationId),{profile,control}=await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId,true),replay=await prior(tx,actorId,key,hash);if(replay)return replay;
   const p=await payout(tx,id,true);if(p.version!==version)throw new Error('CONFLICT');if(p.state!=='CANDIDATE')throw new Error('INVALID_TRANSITION');
   const facts=await settlementFacts(tx,a,profile,control,this.options.eliUserId,this.clock(),p.amountMinor.toString(),true);
   if(control.version!==p.controlVersion||control.destinationId!==p.destinationId)throw new Error('STALE_APPROVAL');if(!facts.decision.eligible)throw new Error(facts.decision.blockers.join(','));if(await blockedByClaim(tx,a.id))throw new Error('OPEN_CLAIM');
   const journal=await postLedgerTransaction(tx,{orderId:a.orderId,sourceKey:'payout-reserved:'+id,currency:p.currency,kind:'PAYOUT_RESERVED',paymentEventId:null},[{allocationId:a.id,currency:p.currency,account:'PARTNER_AVAILABLE',direction:'DEBIT',amountMinor:p.amountMinor.toString()},{allocationId:a.id,currency:p.currency,account:'PARTNER_INFLIGHT',direction:'CREDIT',amountMinor:p.amountMinor.toString()}]);
   await tx.$executeRaw`INSERT INTO "SellerPayoutApproval" ("payoutId","actorId",reason,"journalId") VALUES (${id},${actorId},${reason},${journal.id})`;
   await tx.$executeRaw`UPDATE "SellerPayout" SET state='ELI_APPROVED',version=version+1 WHERE id=${id}`;const result={id,state:'ELI_APPROVED',version:version+1};await event(tx,a.partnerId,actorId,key,hash,'PAYOUT_APPROVED',result);return result;
  });
 }
 async read(actorId:string,id:string){partnerId.parse(actorId);partnerId.parse(id);return this.client.$transaction(async tx=>{const p=await payout(tx,id),a=await settlementAllocation(tx,p.allocationId);await settlementScope(tx,actorId,a.partnerId,this.options.eliUserId,a.orderId);return {id:p.id,allocationId:p.allocationId,state:p.state,version:p.version,amountMinor:p.amountMinor.toString(),currency:p.currency};});}
 private async restore(tx:Tx,p:Payout,orderId:string,key:string){await postLedgerTransaction(tx,{orderId,sourceKey:key+':'+p.id,currency:p.currency,kind:'PAYOUT_FAILED',paymentEventId:null},[{allocationId:p.allocationId,currency:p.currency,account:'PARTNER_INFLIGHT',direction:'DEBIT',amountMinor:p.amountMinor.toString()},{allocationId:p.allocationId,currency:p.currency,account:'PARTNER_AVAILABLE',direction:'CREDIT',amountMinor:p.amountMinor.toString()}]);}
 async runOnce(provider:PayoutProvider,id:string):Promise<{status:string}>{
  gate(provider.scope,provider.name);partnerId.parse(id);
  const claim=await this.client.$transaction(async tx=>{
   const identity=await payout(tx,id),a=await settlementAllocation(tx,identity.allocationId);await settlementProofLocks(tx,a,this.options.eliUserId?[this.options.eliUserId]:[]);
   const p=await payout(tx,id,true);if(p.provider!==provider.name||provider.name!==this.options.providerName||a.scope!==provider.scope)throw new Error('PROVIDER_MISMATCH');
   if(['CANDIDATE','SUCCEEDED','FAILED','BLOCKED','MANUAL_REVIEW'].includes(p.state))return {status:p.state};
   const now=this.clock();if(p.leaseUntil&&+p.leaseUntil>+now)return {status:'BUSY'};if(+p.nextAttemptAt>+now)return {status:'NOT_DUE'};
   if(p.attempts>=20){await tx.$executeRaw`UPDATE "SellerPayout" SET state='MANUAL_REVIEW',version=version+1 WHERE id=${id}`;return {status:'MANUAL_REVIEW'};}
   const mode=p.state==='ELI_APPROVED'?'REQUEST':'LOOKUP';
   if(mode==='REQUEST'){
    const [approval]=await tx.$queryRaw<{actorId:string}[]>`SELECT "actorId" FROM "SellerPayoutApproval" WHERE "payoutId"=${id}`;
    const eli=this.options.eliUserId?await tx.user.findUnique({where:{id:this.options.eliUserId}}):null;
    const [control]=await tx.$queryRaw<{version:number;destinationId:string|null;qualificationId:string|null;coverageId:string|null}[]>`SELECT * FROM "SettlementControl" WHERE "partnerId"=${a.partnerId}`;
    const profile=await tx.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},select:{id:true,ownerId:true,state:true}});
    const eligible=control?await settlementFacts(tx,a,profile,control,this.options.eliUserId,now,p.amountMinor.toString(),true,p.amountMinor.toString()):null;
    if(!eli||eli.deletedAt||approval?.actorId!==eli.id||control?.version!==p.controlVersion||control?.destinationId!==p.destinationId||!eligible?.decision.eligible||await blockedByClaim(tx,a.id)){
     await this.restore(tx,p,a.orderId,'payout-unsubmitted');await tx.$executeRaw`UPDATE "SellerPayout" SET state='BLOCKED',version=version+1 WHERE id=${id}`;return {status:'BLOCKED'};
    }
   }
   const [destination]=await tx.$queryRaw<{providerRef:string}[]>`SELECT "providerRef" FROM "SettlementDestinationRevision" WHERE id=${p.destinationId}`;
   const token=randomUUID();await tx.$executeRaw`UPDATE "SellerPayout" SET state='PROCESSING',"leaseToken"=${token},"leaseUntil"=(${new Date(+now+30000)}::timestamptz AT TIME ZONE 'UTC'),attempts=attempts+1,version=version+1 WHERE id=${id}`;
   await tx.$executeRaw`INSERT INTO "SellerPayoutAttempt" (id,"payoutId","leaseToken",mode) VALUES (${randomUUID()},${id},${token},${mode})`;
   return {status:'CLAIMED',mode,token,command:{jobId:id,amountMinor:p.amountMinor.toString(),currency:p.currency,destinationReference:destination.providerRef}};
  });
  if(!claim.command)return {status:claim.status};
  try{const proof=await (claim.mode==='REQUEST'?provider.request(claim.command):provider.lookup(claim.command));if(proof)return await this.receive(provider,proof.raw,proof.signature);}catch{/* An uncertain external outcome retains the reserved liability. */}
  await this.client.$transaction(async tx=>{const identity=await payout(tx,id),a=await settlementAllocation(tx,identity.allocationId);await settlementProofLocks(tx,a,[]);const p=await payout(tx,id,true);if(p.leaseToken!==claim.token||['SUCCEEDED','FAILED','BLOCKED'].includes(p.state))return;await tx.$executeRaw`UPDATE "SellerPayout" SET state='RECONCILIATION_REQUIRED',"leaseToken"=NULL,"leaseUntil"=NULL,"nextAttemptAt"=(${new Date(+this.clock()+1000)}::timestamptz AT TIME ZONE 'UTC'),version=version+1 WHERE id=${id}`;});
  return {status:'RECONCILIATION_REQUIRED'};
 }
 async receive(provider:PayoutProvider,raw:string,signature:string):Promise<{status:string}>{
  gate(provider.scope,provider.name);if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_PROOF');const proof=proofInput.parse(provider.verify(raw,signature)),hash=sha(raw);
  return this.client.$transaction(async tx=>{
   const identity=await payout(tx,proof.jobId),a=await settlementAllocation(tx,identity.allocationId);await settlementProofLocks(tx,a,[]);const p=await payout(tx,proof.jobId,true);
   const [destination]=await tx.$queryRaw<{providerRef:string}[]>`SELECT "providerRef" FROM "SettlementDestinationRevision" WHERE id=${p.destinationId}`;
   if(p.provider!==provider.name||provider.name!==this.options.providerName||a.scope!==provider.scope||proof.amountMinor!==p.amountMinor.toString()||proof.currency!==p.currency||proof.destinationHash!==sha(destination.providerRef))throw new Error('TRANSFER_PROOF_MISMATCH');
   const [previous]=await tx.$queryRaw<{payoutId:string;payloadHash:string}[]>`SELECT "payoutId","payloadHash" FROM "SellerPayoutProviderEvent" WHERE provider=${provider.name} AND "eventId"=${proof.eventId}`;
   if(previous){if(previous.payoutId!==p.id||previous.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return {status:p.state};}
   if(['SUCCEEDED','FAILED'].includes(p.state)){if(proof.outcome===p.state||proof.outcome==='PROCESSING')return {status:p.state};throw new Error('CONFLICTING_PROVIDER_RESULT');}
   if(!p.attempts||p.state==='BLOCKED')throw new Error('TRANSFER_NOT_REQUESTED');
   await tx.$executeRaw`INSERT INTO "SellerPayoutProviderEvent" (id,"payoutId",provider,"eventId","payloadHash",outcome,payload) VALUES (${randomUUID()},${p.id},${provider.name},${proof.eventId},${hash},${proof.outcome},${JSON.stringify(proof)}::jsonb)`;
   let state:string=proof.outcome==='SUCCEEDED'||proof.outcome==='FAILED'?proof.outcome:'RECONCILIATION_REQUIRED';
   if(proof.outcome==='SUCCEEDED')await postLedgerTransaction(tx,{orderId:a.orderId,sourceKey:'payout-paid:'+p.id,currency:p.currency,kind:'PAYOUT_SUCCEEDED',paymentEventId:null},[{allocationId:a.id,currency:p.currency,account:'PARTNER_INFLIGHT',direction:'DEBIT',amountMinor:p.amountMinor.toString()},{allocationId:a.id,currency:p.currency,account:'FUNDS',direction:'CREDIT',amountMinor:p.amountMinor.toString()}]);
   else if(proof.outcome==='FAILED')await this.restore(tx,p,a.orderId,'payout-failed');
   else if(proof.outcome==='NOT_FOUND'){const [attempt]=await tx.$queryRaw<{mode:string}[]>`SELECT mode FROM "SellerPayoutAttempt" WHERE "payoutId"=${p.id} AND "leaseToken"=${p.leaseToken}`;if(attempt?.mode==='LOOKUP')state='ELI_APPROVED';}
   await tx.$executeRaw`UPDATE "SellerPayout" SET state=${state},"leaseToken"=NULL,"leaseUntil"=NULL,"nextAttemptAt"=(${new Date(+this.clock()+1000)}::timestamptz AT TIME ZONE 'UTC'),version=version+1 WHERE id=${p.id}`;
   await tx.auditEvent.create({data:{action:'seller_payout.provider_result',resourceId:p.id,metadata:{outcome:proof.outcome}}});return {status:state};
  });
 }
}
