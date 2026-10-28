import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {partnerChannelInput,publicPartnerProfile} from '../domain/publication';
import {partnerId} from '../domain/validation';
import {activeRankingPolicy,rankingCandidates} from './snapshot';
import {PartnerPerformanceSources} from './repository';
import {rankingPolicyInput} from './policy';
import {computePartnerRanking} from './score';
import type {PerformanceCohort,EvidenceScope} from './types';
export type ProviderCard={id:string;businessName:string;href:string;location:string;score?:{basisPoints:number;position:number;deliveredUnits:number;reviewCount:number;dispatchSampleUnits:number;components:{metric:string;numerator:number;denominator:number;weightBps:number}[]}};
export type ProviderResult={mode:'DISCOVERY'|'PENDING'|'RANKED';scope:EvidenceScope;items:ProviderCard[];total:number;page:number;limit:number;policy:null|{id:string;version:number;cutoff:string;windowMs:number;minimumDeliveredUnits:number;criteria:{metric:string;weightBps:number;minimumSamples:number}[]}};
export class PartnerRankingPublic {
 constructor(private client:PrismaClient,private options:{eliUserId?:string;clock?:()=>Date;partnerLimit?:number}={}){}
 async readTopProviders(cohort:PerformanceCohort,input:{page?:number;limit?:number;scope?:EvidenceScope;partnerId?:string}={}):Promise<ProviderResult>{
  partnerChannelInput.parse(cohort);const q=z.object({page:z.number().int().min(1).max(100000).default(1),limit:z.number().int().min(1).max(24).default(6),scope:z.enum(['REAL','TEST_ONLY']).default('REAL'),partnerId:partnerId.optional()}).strict().parse(input),now=(this.options.clock??(()=>new Date()))(),bound=z.number().int().min(1).max(1000).parse(this.options.partnerLimit??200);
  if(q.scope==='TEST_ONLY'&&process.env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');
  return this.client.$transaction(async tx=>{
   await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
   const base:ProviderResult={mode:'DISCOVERY',scope:q.scope,items:[],total:0,page:q.page,limit:q.limit,policy:null};
   const [ready]=await tx.$queryRaw<{supply:boolean;ranking:boolean}[]>`SELECT to_regclass('"PartnerLiveSupply"') IS NOT NULL AS supply,to_regclass('"RankingPolicyRevision"') IS NOT NULL AS ranking`;
   if(!ready.supply)return base;
   const candidates=await rankingCandidates(tx,cohort,bound,now),cards=new Map<string,ProviderCard>();
   for(const candidate of candidates){const p=publicPartnerProfile.safeParse(candidate.definition);if(p.success&&/^[a-z0-9-]{1,150}$/.test(candidate.slug))cards.set(candidate.id,{id:candidate.id,businessName:p.data.businessName,location:[p.data.country,p.data.province,p.data.city].filter(Boolean).join(' / '),href:'/fa/partners/'+candidate.slug});}
   const paginate=(items:ProviderCard[])=>{const filtered=q.partnerId?items.filter(x=>x.id===q.partnerId):items;return {items:filtered.slice((q.page-1)*q.limit,q.page*q.limit),total:filtered.length};};
   const active=ready.ranking?await activeRankingPolicy(tx,q.scope,cohort,this.options.eliUserId):null;if(!active)return {...base,...paginate([...cards.values()])};
   const policy=rankingPolicyInput.parse(active.definition),[snapshot]=await tx.$queryRaw<{id:string;cutoff:Date;fromTime:Date}[]>`SELECT s.id,s.cutoff,s."fromTime" FROM "PartnerRankingHead" h JOIN "PartnerRankingSnapshot" s ON s.id=h."snapshotId" WHERE h.scope=${q.scope} AND h.cohort=${cohort} AND s."policyId"=${active.id}`;
   if(!snapshot||+snapshot.cutoff>+now+1000||+now>+snapshot.cutoff+policy.windowMs||+snapshot.cutoff-+snapshot.fromTime!==policy.windowMs)return {...base,mode:'PENDING',...paginate([...cards.values()])};
   const entries=await tx.$queryRaw<{partnerId:string;profileRevisionId:string;sourceDigest:string;scoreBps:number}[]>`SELECT "partnerId","profileRevisionId","sourceDigest","scoreBps" FROM "PartnerRankingEntry" WHERE "snapshotId"=${snapshot.id} ORDER BY position LIMIT ${bound+1}`;if(entries.length>bound)throw new Error('PARTNER_LIMIT_EXCEEDED');
   const reader=new PartnerPerformanceSources(this.client),items:ProviderCard[]=[];let sources=0;
   for(const entry of entries){const card=cards.get(entry.partnerId),candidate=candidates.find(c=>c.id===entry.partnerId);if(!card||candidate?.publishedRevisionId!==entry.profileRevisionId)continue;
    const facts=await reader.readPartnerPerformanceFacts(entry.partnerId,cohort,snapshot.cutoff,{scope:q.scope,from:snapshot.fromTime,transaction:tx});sources+=facts.sourceCount;if(sources>50000)throw new Error('SOURCE_LIMIT_EXCEEDED');if(facts.sourceDigest!==entry.sourceDigest)continue;
    const score=computePartnerRanking(facts,policy);if(score.status!=='ranked'||score.scoreBps!==entry.scoreBps)continue;
    items.push({...card,score:{basisPoints:score.scoreBps,position:items.length+1,deliveredUnits:facts.deliveredUnits,reviewCount:facts.purchaseReviews.count,dispatchSampleUnits:facts.dispatchSampleUnits,components:score.components}});
   }
   return {...base,mode:items.length?'RANKED':'PENDING',...paginate(items),policy:{id:active.id,version:active.version,cutoff:snapshot.cutoff.toISOString(),windowMs:policy.windowMs,minimumDeliveredUnits:policy.minimumDeliveredUnits,criteria:policy.criteria}};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead,timeout:60000});
 }
}
