import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {partnerId,requestKeyInput} from '../../partners/domain/validation';
import {settlementScope} from './eligibility';
import {requireFinance} from './finance-authority';
import {postLedgerTransaction} from './repository';
import {minor} from '../domain/money';
export type RefundTransferRequest={jobId:string;intentId:string;amountMinor:string;currency:string;originalReference:string};
export type SignedRefundProof={raw:string;signature:string};
export interface RefundTransferProvider {name:string;scope:'TEST_ONLY'|'REAL';request(command:RefundTransferRequest):Promise<SignedRefundProof|null>;lookup(command:RefundTransferRequest):Promise<SignedRefundProof|null>;verify(raw:string,signature:string):unknown;}
type Tx=Prisma.TransactionClient;
type Intent={id:string;caseId:string;orderId:string;allocationId:string;amountMinor:bigint;currency:string;providerReference:string;state:string;scope:string;partnerId:string};
type Job={id:string;intentId:string;provider:string;authorityRevisionId:string;state:string;attempts:number;generation:number;leaseToken:string|null;leaseUntil:Date|null;nextAttemptAt:Date};
const proofInput=z.object({jobId:partnerId,intentId:partnerId,eventId:partnerId,amountMinor:minor.refine(v=>BigInt(v)>0n),currency:z.string().regex(/^[A-Z]{3}$/),referenceHash:z.string().regex(/^[a-f0-9]{64}$/),outcome:z.enum(['PROCESSING','SUCCEEDED','FAILED','NOT_FOUND'])}).strict();
const sha=(text:string)=>createHash('sha256').update(text).digest('hex');
function available(provider:{scope:string;name:string}){if(provider.scope==='REAL')throw new Error('REAL_PROVIDER_UNAVAILABLE');if(provider.scope!=='TEST_ONLY'||process.env.NODE_ENV==='production')throw new Error('TEST_PROVIDER_FORBIDDEN');z.string().min(2).max(120).regex(/^[a-zA-Z0-9_-]+$/).parse(provider.name);}
async function intent(tx:Pick<Tx,'$queryRaw'>,id:string){
 const [row]=await tx.$queryRaw<Intent[]>`SELECT i.*,a."partnerId",p.scope FROM "ProtectedRefundIntent" i JOIN "SellerAllocation" a ON a.id=i."allocationId" JOIN "ProtectedOrder" o ON o."orderId"=i."orderId" JOIN "ProtectionPolicyRevision" p ON p.id=o."policyRevisionId" WHERE i.id=${id}`;
 if(!row)throw new Error('NOT_FOUND');return row;
}
/** Verified provider results must still reconcile after buyer/Finance deletion.
 * This is a private evidence path, not an actor-controlled permission bypass. */
export async function settlementProofLocks(tx:Tx,i:Pick<Intent,'orderId'>,extraIds:string[]){
 const rows=await tx.$queryRaw<{ownerId:string;partnerId:string;buyerId:string}[]>`SELECT p."ownerId",p.id AS "partnerId",o."userId" AS "buyerId" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN "PhysicalOrder" o ON o.id=a."orderId" WHERE a."orderId"=${i.orderId}`;
 const users=[...new Set([...extraIds,...rows.flatMap(r=>[r.ownerId,r.buyerId])])].sort();
 if(users.length)await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(users)}) ORDER BY id FOR NO KEY UPDATE`);
 const partners=[...new Set(rows.map(r=>r.partnerId))].sort();
 if(partners.length)await tx.$queryRaw(Prisma.sql`SELECT id FROM "PartnerProfile" WHERE id IN (${Prisma.join(partners)}) ORDER BY id FOR UPDATE`);
 await tx.$queryRaw`SELECT id FROM "PhysicalOrder" WHERE id=${i.orderId} FOR UPDATE`;
}
const proofLocks=settlementProofLocks;
export class RefundTransfers {
 private clock:()=>Date;
 constructor(private client:PrismaClient,private options:{eliUserId?:string;providerName:string;clock?:()=>Date}){this.clock=options.clock??(()=>new Date());}
 async enqueue(actorId:string,intentId:string,key:string){
  partnerId.parse(actorId);partnerId.parse(intentId);requestKeyInput.parse(key);available({name:this.options.providerName,scope:'TEST_ONLY'});
  const hash=sha('refund.enqueue:'+intentId);
  return this.client.$transaction(async tx=>{
   const i=await intent(tx,intentId);if(i.scope!=='TEST_ONLY')throw new Error('REAL_PROVIDER_UNAVAILABLE');await settlementScope(tx,actorId,i.partnerId,this.options.eliUserId,i.orderId,'FINANCE');
   const [prior]=await tx.$queryRaw<{payloadHash:string;result:{id:string}}[]>`SELECT "payloadHash",result FROM "SettlementAuthorityEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;
   if(prior){if(prior.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return prior.result;}
   const [grant]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "FinanceAuthorityRevision" WHERE "userId"=${actorId} ORDER BY version DESC LIMIT 1`;
   let [job]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE "intentId"=${intentId} ORDER BY generation DESC LIMIT 1 FOR UPDATE`;
   if(!job&&i.state!=='AUTHORIZED')throw new Error('INVALID_TRANSITION');
   if(!job){const id=randomUUID();[job]=await tx.$queryRaw<Job[]>`INSERT INTO "ProtectedRefundJob" (id,"intentId",provider,"authorityRevisionId","nextAttemptAt") VALUES (${id},${intentId},${this.options.providerName},${grant.id},(${this.clock()}::timestamptz AT TIME ZONE 'UTC')) RETURNING *`;}
   else if(job.state==='BLOCKED')await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET "authorityRevisionId"=${grant.id},state='PENDING',"nextAttemptAt"=(${this.clock()}::timestamptz AT TIME ZONE 'UTC'),version=version+1 WHERE id=${job.id}`;
   const result={id:job.id};await tx.$executeRaw`INSERT INTO "SettlementAuthorityEvent" (id,"partnerId","actorId","requestKey","payloadHash",action,result) VALUES (${randomUUID()},${i.partnerId},${actorId},${key},${hash},'REFUND_ENQUEUE',${JSON.stringify(result)}::jsonb)`;return result;
  });
 }
 async retryFailed(actorId:string,intentId:string,previousJobId:string,reason:string,key:string){
  partnerId.parse(actorId);partnerId.parse(intentId);partnerId.parse(previousJobId);requestKeyInput.parse(key);reason=z.string().trim().min(5).max(1000).parse(reason);available({scope:'TEST_ONLY',name:this.options.providerName});
  const hash=sha(JSON.stringify(['refund.retry',intentId,previousJobId,reason]));
  return this.client.$transaction(async tx=>{
   const i=await intent(tx,intentId);if(i.scope!=='TEST_ONLY')throw new Error('REAL_PROVIDER_UNAVAILABLE');await settlementScope(tx,actorId,i.partnerId,this.options.eliUserId,i.orderId,'FINANCE');
   const [replay]=await tx.$queryRaw<{payloadHash:string;result:{id:string}}[]>`SELECT "payloadHash",result FROM "SettlementAuthorityEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;if(replay){if(replay.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return replay.result;}
   const [last]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE "intentId"=${intentId} ORDER BY generation DESC LIMIT 1 FOR UPDATE`;
   const [failure]=await tx.$queryRaw<{exists:boolean}[]>`SELECT EXISTS(SELECT 1 FROM "ProtectedRefundProviderEvent" WHERE "jobId"=${previousJobId} AND outcome='FAILED') AS exists`;
   if(!last||last.id!==previousJobId||last.state!=='FAILED'||i.state!=='FAILED'||!failure.exists)throw new Error('VERIFIED_TERMINAL_FAILURE_REQUIRED');
   if(last.provider!==this.options.providerName)throw new Error('PROVIDER_MISMATCH');
   const [grant]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "FinanceAuthorityRevision" WHERE "userId"=${actorId} ORDER BY version DESC LIMIT 1`,id=randomUUID();
   await tx.$executeRaw`INSERT INTO "ProtectedRefundJob" (id,"intentId",provider,"authorityRevisionId",generation,"predecessorId","nextAttemptAt") VALUES (${id},${intentId},${last.provider},${grant.id},${last.generation+1},${last.id},(${this.clock()}::timestamptz AT TIME ZONE 'UTC'))`;
   await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='AUTHORIZED',version=version+1 WHERE id=${intentId}`;
   const [updatedCase]=await tx.$queryRaw<{version:number}[]>`UPDATE "ProtectedCase" SET state='REFUND_AUTHORIZED',version=version+1 WHERE id=${i.caseId} RETURNING version`;
   await tx.$executeRaw`INSERT INTO "ProtectedCaseEvent" (id,"caseId","actorId","requestKey","payloadHash",action,evidence,result) VALUES (${randomUUID()},${i.caseId},${actorId},${key},${hash},'REFUND_RETRY',${reason},${JSON.stringify({id:i.caseId,version:updatedCase.version,state:'REFUND_AUTHORIZED'})}::jsonb)`;
   const result={id};await tx.$executeRaw`INSERT INTO "SettlementAuthorityEvent" (id,"partnerId","actorId","requestKey","payloadHash",action,result) VALUES (${randomUUID()},${i.partnerId},${actorId},${key},${hash},'REFUND_RETRY',${JSON.stringify(result)}::jsonb)`;
   await tx.auditEvent.create({data:{actorId,resourceId:id,action:'protected_refund.retry_authorized',metadata:{predecessorId:last.id,reasonHash:sha(reason)}}});return result;
  });
 }
 async runOnce(provider:RefundTransferProvider,id:string):Promise<{status:string}>{
  available(provider);partnerId.parse(id);
  const claim=await this.client.$transaction(async tx=>{
   const [identity]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${id}`;if(!identity)throw new Error('NOT_FOUND');
   const i=await intent(tx,identity.intentId),[issuer]=await tx.$queryRaw<{userId:string}[]>`SELECT "userId" FROM "FinanceAuthorityRevision" WHERE id=${identity.authorityRevisionId}`;
   await proofLocks(tx,i,[issuer.userId,...(this.options.eliUserId?[this.options.eliUserId]:[])]);
   const [job]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${id} FOR UPDATE`;
   if(job.provider!==provider.name||provider.name!==this.options.providerName||i.scope!==provider.scope)throw new Error('PROVIDER_MISMATCH');
   const now=this.clock();if(['SUCCEEDED','FAILED','BLOCKED','MANUAL_REVIEW'].includes(job.state))return {status:job.state};
   if(job.leaseUntil&&+job.leaseUntil>+now)return {status:'BUSY'};
   if(+job.nextAttemptAt>+now)return {status:'NOT_DUE'};
   if(job.attempts>=20){await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET state='MANUAL_REVIEW',version=version+1 WHERE id=${id}`;return {status:'MANUAL_REVIEW'};}
   const mode=job.state==='PENDING'?'REQUEST':'LOOKUP';
   if(mode==='REQUEST'){
    try {await requireFinance(tx,issuer.userId,this.options.eliUserId);const [current]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "FinanceAuthorityRevision" WHERE "userId"=${issuer.userId} ORDER BY version DESC LIMIT 1`;if(current.id!==job.authorityRevisionId)throw new Error('STALE_AUTHORITY');}
    catch {await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET state='BLOCKED',version=version+1 WHERE id=${id}`;return {status:'BLOCKED'};}
   }
   const token=randomUUID(),until=new Date(+now+30000);
   await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET state='PROCESSING',"leaseToken"=${token},"leaseUntil"=(${until}::timestamptz AT TIME ZONE 'UTC'),attempts=attempts+1,version=version+1 WHERE id=${id}`;
   await tx.$executeRaw`INSERT INTO "ProtectedRefundAttempt" (id,"jobId","leaseToken",mode) VALUES (${randomUUID()},${id},${token},${mode})`;
   await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='PROCESSING',version=version+1 WHERE id=${i.id}`;
   return {status:'CLAIMED',mode,token,command:{jobId:id,intentId:i.id,amountMinor:i.amountMinor.toString(),currency:i.currency,originalReference:i.providerReference}};
  });
  if(!claim.command)return {status:claim.status};
  // No database transaction or lock is held during request/lookup.
  try {
   const proof=await (claim.mode==='REQUEST'?provider.request(claim.command):provider.lookup(claim.command));
   if(proof)return await this.receive(provider,proof.raw,proof.signature);
  }catch {/* Ambiguity, including an invalid result, never means failure or success. */}
  await this.client.$transaction(async tx=>{
   const [job]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${id}`;const i=await intent(tx,job.intentId);await proofLocks(tx,i,[]);
   const [current]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${id} FOR UPDATE`;
   if(current.leaseToken!==claim.token||['SUCCEEDED','FAILED'].includes(current.state))return;
   await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET state='RECONCILIATION_REQUIRED',"leaseToken"=NULL,"leaseUntil"=NULL,"nextAttemptAt"=(${new Date(+this.clock()+1000)}::timestamptz AT TIME ZONE 'UTC'),version=version+1 WHERE id=${id}`;
   await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='RECONCILIATION_REQUIRED',version=version+1 WHERE id=${i.id}`;
   await tx.$executeRaw`UPDATE "ProtectedCase" SET state='RECONCILIATION_REQUIRED',version=version+1 WHERE id=${i.caseId} AND state<>'REFUNDED'`;
  });
  return {status:'RECONCILIATION_REQUIRED'};
 }
 async receive(provider:RefundTransferProvider,raw:string,signature:string):Promise<{status:string}>{
  available(provider);if(Buffer.byteLength(raw,'utf8')>16384)throw new Error('INVALID_PROOF');
  const proof=proofInput.parse(provider.verify(raw,signature)),payloadHash=sha(raw);
  return this.client.$transaction(async tx=>{
   const [identity]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${proof.jobId}`;if(!identity)throw new Error('NOT_FOUND');
   const i=await intent(tx,identity.intentId);await proofLocks(tx,i,[]);
   const [job]=await tx.$queryRaw<Job[]>`SELECT * FROM "ProtectedRefundJob" WHERE id=${proof.jobId} FOR UPDATE`;
   if(job.provider!==provider.name||provider.name!==this.options.providerName||i.scope!==provider.scope||proof.intentId!==i.id||proof.amountMinor!==i.amountMinor.toString()||proof.currency!==i.currency||proof.referenceHash!==sha(i.providerReference))throw new Error('TRANSFER_PROOF_MISMATCH');
   const [prior]=await tx.$queryRaw<{jobId:string;payloadHash:string}[]>`SELECT "jobId","payloadHash" FROM "ProtectedRefundProviderEvent" WHERE provider=${provider.name} AND "eventId"=${proof.eventId}`;
   if(prior){if(prior.jobId!==job.id||prior.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return {status:job.state};}
   if(['SUCCEEDED','FAILED'].includes(job.state)){
    if(proof.outcome===job.state||proof.outcome==='PROCESSING')return {status:job.state};throw new Error('CONFLICTING_PROVIDER_RESULT');
   }
   if(!job.attempts)throw new Error('TRANSFER_NOT_REQUESTED');
   await tx.$executeRaw`INSERT INTO "ProtectedRefundProviderEvent" (id,"jobId",provider,"eventId","payloadHash",outcome,payload) VALUES (${randomUUID()},${job.id},${provider.name},${proof.eventId},${payloadHash},${proof.outcome},${JSON.stringify(proof)}::jsonb)`;
   if(proof.outcome==='SUCCEEDED'){
    await postLedgerTransaction(tx,{orderId:i.orderId,sourceKey:'refund-paid:'+job.id,currency:i.currency,kind:'REFUND_SUCCEEDED',paymentEventId:null},[{allocationId:i.allocationId,currency:i.currency,account:'REFUND_HELD',direction:'DEBIT',amountMinor:i.amountMinor.toString()},{allocationId:i.allocationId,currency:i.currency,account:'FUNDS',direction:'CREDIT',amountMinor:i.amountMinor.toString()}]);
    await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='SUCCEEDED',version=version+1 WHERE id=${i.id}`;
    const [pending]=await tx.$queryRaw<{count:number}[]>`SELECT count(*)::int AS count FROM "ProtectedRefundIntent" WHERE "caseId"=${i.caseId} AND state<>'SUCCEEDED'`;
    if(!pending.count)await tx.$executeRaw`UPDATE "ProtectedCase" SET state='REFUNDED',version=version+1 WHERE id=${i.caseId}`;
   }else if(proof.outcome==='FAILED'){
    // A verified terminal failure does not return the reserved buyer funds to seller.
    await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='FAILED',version=version+1 WHERE id=${i.id}`;
    await tx.$executeRaw`UPDATE "ProtectedCase" SET state='RECONCILIATION_REQUIRED',version=version+1 WHERE id=${i.caseId}`;
   }else await tx.$executeRaw`UPDATE "ProtectedRefundIntent" SET state='RECONCILIATION_REQUIRED',version=version+1 WHERE id=${i.id}`;
   let state=proof.outcome==='SUCCEEDED'||proof.outcome==='FAILED'?proof.outcome:'RECONCILIATION_REQUIRED';
   if(proof.outcome==='NOT_FOUND'){
    const [attempt]=await tx.$queryRaw<{mode:string}[]>`SELECT mode FROM "ProtectedRefundAttempt" WHERE "jobId"=${job.id} AND "leaseToken"=${job.leaseToken}`;
    if(attempt?.mode==='LOOKUP')state='PENDING';
   }
   await tx.$executeRaw`UPDATE "ProtectedRefundJob" SET state=${state},"leaseToken"=NULL,"leaseUntil"=NULL,"nextAttemptAt"=(${new Date(+this.clock()+1000)}::timestamptz AT TIME ZONE 'UTC'),version=version+1 WHERE id=${job.id}`;
   await tx.auditEvent.create({data:{resourceId:job.id,action:'protected_refund.provider_result',metadata:{outcome:proof.outcome}}});return {status:state};
  });
 }
}
