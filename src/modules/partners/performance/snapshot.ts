import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON} from '../domain/publication';
import {partnerId,requestKeyInput,expectedVersionInput} from '../domain/validation';
import {assertPartnerPermission} from '../domain/authorization';
import {rankingPolicyInput,type RankingPolicy} from './policy';
import {PartnerPerformanceSources} from './repository';
import {computePartnerRanking,orderRankings} from './score';
type Tx=Prisma.TransactionClient;
export type RankingPolicyRow={id:string;scope:'REAL'|'TEST_ONLY';cohort:RankingPolicy['cohort'];state:string;definition:unknown;version:number;approvedById:string|null};
export const rankingHash=(value:unknown)=>createHash('sha256').update(canonicalJSON(value)).digest('hex');
export async function rankingActor(tx:Tx,id:string,eliUserId:string|undefined,eli=false){partnerId.parse(id);await tx.$queryRaw`SELECT id FROM users WHERE id=${id} FOR NO KEY UPDATE`;const user=await tx.user.findUnique({where:{id},include:{roles:true}});assertPartnerPermission(user,eli?'ELI':'STAFF','',eliUserId);return user!;}
async function scopeLock(tx:Tx,scope:string,cohort:string){await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'partner-ranking:'+scope+':'+cohort},0))::text`;}
async function epoch(tx:Tx,cohort:string){await tx.$executeRaw`INSERT INTO "PublicReadVersion" (source,version) VALUES (${'partner-ranking:'+cohort},1) ON CONFLICT(source) DO UPDATE SET version="PublicReadVersion".version+1`;}
async function append(tx:Tx,actorId:string,row:{id:string;state:string;version:number},key:string,hash:string,reason:string){await tx.$executeRaw`INSERT INTO "RankingPolicyEvent" (id,"policyId","actorId","requestKey","payloadHash",action,version,reason,result) VALUES (${randomUUID()},${row.id},${actorId},${key},${hash},${row.state},${row.version},${reason},${JSON.stringify(row)}::jsonb)`;}
async function replay(tx:Tx,actorId:string,key:string,hash:string){const [r]=await tx.$queryRaw<{payloadHash:string;result:{id:string;state:string;version:number}}[]>`SELECT "payloadHash",result FROM "RankingPolicyEvent" WHERE "actorId"=${actorId} AND "requestKey"=${key}`;if(!r)return null;if(r.payloadHash!==hash)throw new Error('IDEMPOTENCY_CONFLICT');return r.result;}
export async function activeRankingPolicy(tx:Tx,scope:string,cohort:string,eliUserId?:string){
 if(!eliUserId)return null;
 const [r]=await tx.$queryRaw<RankingPolicyRow[]>`SELECT p.* FROM "RankingPolicyRevision" p JOIN users u ON u.id=p."approvedById" WHERE p.scope=${scope} AND p.cohort=${cohort} AND p.state='ACTIVE' AND p."approvedById"=${eliUserId} AND u."deletedAt" IS NULL`;
 return r??null;
}
export async function rankingCandidates(tx:Tx,cohort:string,limit:number,now:Date){
 const rows=await tx.$queryRaw<{id:string;slug:string;publishedRevisionId:string;definition:unknown}[]>`SELECT p.id,p.slug,p."publishedRevisionId",r.definition FROM "PartnerProfile" p JOIN "PartnerProfileRevision" r ON r.id=p."publishedRevisionId" JOIN users u ON u.id=p."ownerId" WHERE p.state='PUBLISHED' AND u."deletedAt" IS NULL AND EXISTS(SELECT 1 FROM "PartnerLiveSupply" v WHERE v."partnerId"=p.id AND v.channel=${cohort} AND (v."expiresAt" IS NULL OR v."expiresAt">(${now}::timestamptz AT TIME ZONE 'UTC'))) ORDER BY p.id LIMIT ${limit+1}`;
 if(rows.length>limit)throw new Error('PARTNER_LIMIT_EXCEEDED');return rows;
}
export class PartnerRankings {
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date;partnerLimit?:number}={}){}
 async listPolicies(actorId:string){return this.client.$transaction(async tx=>{await rankingActor(tx,actorId,this.options.eliUserId);return tx.$queryRaw<RankingPolicyRow[]>`SELECT id,scope,cohort,state,definition,version,"approvedById" FROM "RankingPolicyRevision" ORDER BY (state='ACTIVE') DESC,"createdAt" DESC,id LIMIT 50`;});}
 async createDraft(actorId:string,definition:unknown,key:string){
  requestKeyInput.parse(key);const p=rankingPolicyInput.parse(definition),hash=rankingHash(['draft',p]);if(p.scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');
  return this.client.$transaction(async tx=>{await rankingActor(tx,actorId,this.options.eliUserId);const prior=await replay(tx,actorId,key,hash);if(prior)return prior;const row={id:randomUUID(),state:'DRAFT',version:1};await tx.$executeRaw`INSERT INTO "RankingPolicyRevision" (id,scope,cohort,definition,"createdById") VALUES (${row.id},${p.scope},${p.cohort},${JSON.stringify(p)}::jsonb,${actorId})`;await append(tx,actorId,row,key,hash,'Explicit draft; no activation');return row;});
 }
 async decide(actorId:string,id:string,version:number,action:'APPROVE'|'ACTIVATE'|'WITHDRAW',reason:string,key:string){
  partnerId.parse(id);requestKeyInput.parse(key);expectedVersionInput.parse(version);z.enum(['APPROVE','ACTIVATE','WITHDRAW']).parse(action);reason=z.string().trim().min(5).max(2000).parse(reason);const hash=rankingHash([id,version,action,reason]);
  return this.client.$transaction(async tx=>{
   await rankingActor(tx,actorId,this.options.eliUserId,true);const prior=await replay(tx,actorId,key,hash);if(prior)return prior;const [initial]=await tx.$queryRaw<RankingPolicyRow[]>`SELECT * FROM "RankingPolicyRevision" WHERE id=${id}`;if(!initial)throw new Error('NOT_FOUND');await scopeLock(tx,initial.scope,initial.cohort);
   const [p]=await tx.$queryRaw<RankingPolicyRow[]>`SELECT * FROM "RankingPolicyRevision" WHERE id=${id} FOR UPDATE`;if(p.version!==version)throw new Error('CONFLICT');rankingPolicyInput.parse(p.definition);if(p.scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');
   const next=action==='APPROVE'?'APPROVED':action==='ACTIVATE'?'ACTIVE':'WITHDRAWN';if(action==='APPROVE'?p.state!=='DRAFT':action==='ACTIVATE'?p.state!=='APPROVED':!['APPROVED','ACTIVE'].includes(p.state))throw new Error('INVALID_TRANSITION');
   if(action==='ACTIVATE'){
    const old=await tx.$queryRaw<RankingPolicyRow[]>`SELECT * FROM "RankingPolicyRevision" WHERE scope=${p.scope} AND cohort=${p.cohort} AND state='ACTIVE' ORDER BY id FOR UPDATE`;
    for(const previous of old){await tx.$executeRaw`UPDATE "RankingPolicyRevision" SET state='WITHDRAWN',version=version+1 WHERE id=${previous.id}`;await append(tx,actorId,{id:previous.id,state:'WITHDRAWN',version:previous.version+1},rankingHash(['superseded',key,previous.id]),hash,'Superseded by explicitly activated policy '+id);}
   }
   await tx.$executeRaw`UPDATE "RankingPolicyRevision" SET state=${next},version=version+1,"approvedById"=COALESCE("approvedById",${actorId}) WHERE id=${id}`;const result={id,state:next,version:version+1};await append(tx,actorId,result,key,hash,reason);
   if(action!=='APPROVE'){
    if(action==='ACTIVATE')await tx.$executeRaw`DELETE FROM "PartnerRankingHead" WHERE scope=${p.scope} AND cohort=${p.cohort}`;
    else await tx.$executeRaw`DELETE FROM "PartnerRankingHead" h USING "PartnerRankingSnapshot" s WHERE h."snapshotId"=s.id AND s."policyId"=${id} AND h.scope=${p.scope} AND h.cohort=${p.cohort}`;
    await epoch(tx,p.cohort);
   }return result;
  });
 }
 async rebuildRanking(actorId:string,id:string,cutoff:Date):Promise<{id:string;count:number}>{
  partnerId.parse(id);z.date().parse(cutoff);const now=(this.options.clock??(()=>new Date()))();if(+cutoff>+now+1000)throw new Error('FUTURE_CUTOFF');const limit=z.number().int().min(1).max(1000).parse(this.options.partnerLimit??200);
  for(let attempt=0;;attempt++)try{return await this.client.$transaction(async tx=>{
   await rankingActor(tx,actorId,this.options.eliUserId);const [p]=await tx.$queryRaw<RankingPolicyRow[]>`SELECT * FROM "RankingPolicyRevision" WHERE id=${id}`;if(!p)throw new Error('NOT_FOUND');await scopeLock(tx,p.scope,p.cohort);const active=await activeRankingPolicy(tx,p.scope,p.cohort,this.options.eliUserId);if(!active||active.id!==id)throw new Error('ACTIVE_POLICY_REQUIRED');const policy=rankingPolicyInput.parse(p.definition);if(policy.scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');
   const from=new Date(+cutoff-policy.windowMs);z.date().parse(from);const candidates=await rankingCandidates(tx,p.cohort,limit,now),reader=new PartnerPerformanceSources(this.client),captured=[];let totalSources=0;
   for(const candidate of candidates){const facts=await reader.readPartnerPerformanceFacts(candidate.id,policy.cohort,cutoff,{from,scope:policy.scope,transaction:tx});totalSources+=facts.sourceCount;if(totalSources>50000)throw new Error('SOURCE_LIMIT_EXCEEDED');captured.push({partnerId:candidate.id,profileRevisionId:candidate.publishedRevisionId,facts,result:computePartnerRanking(facts,policy)});}
   const summary={engine:'ranking-v1',policy,captured},digest=rankingHash(summary),ordered=orderRankings(captured.map(c=>c.result));let [snapshot]=await tx.$queryRaw<{id:string}[]>`SELECT id FROM "PartnerRankingSnapshot" WHERE "policyId"=${id} AND cutoff=(${cutoff}::timestamptz AT TIME ZONE 'UTC') AND digest=${digest}`;
   if(!snapshot){snapshot={id:randomUUID()};await tx.$executeRaw`INSERT INTO "PartnerRankingSnapshot" (id,"policyId",scope,cohort,"fromTime",cutoff,digest,summary) VALUES (${snapshot.id},${id},${p.scope},${p.cohort},(${from}::timestamptz AT TIME ZONE 'UTC'),(${cutoff}::timestamptz AT TIME ZONE 'UTC'),${digest},${JSON.stringify(summary)}::jsonb)`;
    for(let i=0;i<ordered.length;i++){const result=ordered[i],source=captured.find(c=>c.partnerId===result.partnerId)!;await tx.$executeRaw`INSERT INTO "PartnerRankingEntry" ("snapshotId","partnerId","profileRevisionId",position,"scoreBps","sourceDigest",facts,explanation) VALUES (${snapshot.id},${source.partnerId},${source.profileRevisionId},${i+1},${result.scoreBps},${source.facts.sourceDigest},${JSON.stringify(source.facts)}::jsonb,${JSON.stringify(result.components)}::jsonb)`;}
   }
   await tx.$executeRaw`INSERT INTO "PartnerRankingHead" (scope,cohort,"snapshotId") VALUES (${p.scope},${p.cohort},${snapshot.id}) ON CONFLICT(scope,cohort) DO UPDATE SET "snapshotId"=EXCLUDED."snapshotId"`;await epoch(tx,p.cohort);return {id:snapshot.id,count:ordered.length};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000});}catch(error){const e=error as {code?:string;meta?:{code?:string}};if(attempt>=2||!(e.code==='P2034'||e.code==='P2010'&&['40001','40P01','23505'].includes(e.meta?.code??'')))throw error;}
 }
}
