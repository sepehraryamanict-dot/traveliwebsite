import {type Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON} from '../../partners/domain/publication';
import {assertPartnerPermission} from '../../partners/domain/authorization';
import {partnerId,expectedVersionInput,requestKeyInput} from '../../partners/domain/validation';
import {protectionPolicy} from '../domain/policy';

type Tx=Prisma.TransactionClient;
type PolicyResult={id:string;state:string;version:number};
const scopeInput=z.enum(['TEST_ONLY','REAL']),nextState=z.enum(['APPROVED','ACTIVE','RETIRED']);
const reasonInput=z.string().trim().min(1).max(1000);
const hash=(value:unknown)=>createHash('sha256').update(canonicalJSON(value)).digest('hex');
async function previous(tx:Tx,actorId:string,key:string,payloadHash:string){
 const [event]=await tx.$queryRaw<{payloadHash:string;result:PolicyResult}[]>`SELECT "payloadHash",result FROM "ProtectionPolicyEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;
 if(!event)return null;if(event.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return event.result;
}
async function record(tx:Tx,actorId:string,key:string,payloadHash:string,result:PolicyResult,reason:string){
 await tx.$executeRaw`INSERT INTO "ProtectionPolicyEvent" (id,"policyRevisionId","actorId","requestKey","payloadHash",action,version,reason,result) VALUES (${randomUUID()},${result.id},${actorId},${key},${payloadHash},${result.state},${result.version},${reason},${JSON.stringify(result)}::jsonb)`;
 await tx.auditEvent.create({data:{actorId,resourceId:result.id,action:'settlements.policy.'+result.state.toLowerCase(),metadata:{version:result.version}}});
}
/** Immutable policy settings; all changes require a new revision, not an edit.
 * This boundary never chooses commercial settings or enables a real provider.
 */
export class ProtectionPolicies {
 constructor(private client:PrismaClient,private options:{eliUserId?:string}={}){}
 private async actor(tx:Tx,actorId:string,permission:'STAFF'|'ELI'){
  await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;
  const actor=await tx.user.findUnique({where:{id:actorId},include:{roles:true}});
  assertPartnerPermission(actor,permission,'',this.options.eliUserId);
 }
 async createDraft(actorId:string,scope:unknown,definition:unknown,key:string):Promise<PolicyResult>{
  partnerId.parse(actorId);requestKeyInput.parse(key);const kind=scopeInput.parse(scope),policy=protectionPolicy.parse(definition),payloadHash=hash(['policy.create',kind,policy]);
  if(kind==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_POLICY_FORBIDDEN');
  return this.client.$transaction(async tx=>{
   await this.actor(tx,actorId,'STAFF');const prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   const result={id:randomUUID(),state:'DRAFT',version:1};
   await tx.$executeRaw`INSERT INTO "ProtectionPolicyRevision" (id,scope,state,definition,"createdById") VALUES (${result.id},${kind},'DRAFT',${JSON.stringify(policy)}::jsonb,${actorId})`;
   await record(tx,actorId,key,payloadHash,result,'Explicit policy draft');return result;
  });
 }
 async transition(actorId:string,id:string,version:number,next:unknown,reason:string,key:string):Promise<PolicyResult>{
  partnerId.parse(actorId);partnerId.parse(id);expectedVersionInput.parse(version);requestKeyInput.parse(key);const state=nextState.parse(next);reason=reasonInput.parse(reason);const payloadHash=hash(['policy.transition',id,version,state,reason]);
  return this.client.$transaction(async tx=>{
   await this.actor(tx,actorId,'ELI');
   const [policy]=await tx.$queryRaw<{state:string;scope:string;version:number;definition:unknown;approvedById:string|null}[]>`SELECT state,scope,version,definition,"approvedById" FROM "ProtectionPolicyRevision" WHERE id=${id} FOR UPDATE`;
   if(!policy)throw new Error('NOT_FOUND');
   if(state!=='RETIRED'&&policy.scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_POLICY_FORBIDDEN');
   const prior=await previous(tx,actorId,key,payloadHash);if(prior)return prior;
   if(policy.version!==version)throw new Error('CONFLICT');
   if(!(state==='APPROVED'&&policy.state==='DRAFT'||state==='ACTIVE'&&policy.state==='APPROVED'||state==='RETIRED'&&['DRAFT','APPROVED','ACTIVE'].includes(policy.state)))throw new Error('INVALID_TRANSITION');
   protectionPolicy.parse(policy.definition);
   if(state==='ACTIVE'){
    if(policy.approvedById!==actorId)throw new Error('STALE_APPROVAL');
    if(policy.scope==='REAL')throw new Error('REAL_PROVIDER_UNAVAILABLE');
   }
   await tx.$executeRaw`UPDATE "ProtectionPolicyRevision" SET state=${state},version=version+1,"approvedById"=${state==='APPROVED'?actorId:policy.approvedById} WHERE id=${id}`;
   const result={id,state,version:version+1};await record(tx,actorId,key,payloadHash,result,reason);return result;
  });
 }
}
