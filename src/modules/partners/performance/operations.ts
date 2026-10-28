import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {partnerId} from '../domain/validation';
import {assertPartnerPermission} from '../domain/authorization';
import {activeRankingPolicy,PartnerRankings,rankingCandidates} from './snapshot';
export function rankingCommandInput(args:string[],env:Record<string,string|undefined>){
 const values:Record<string,unknown>={apply:false};
 const names:Record<string,string>={'--host':'host','--database':'database','--origin':'origin','--scope':'scope','--policy':'policy','--actor':'actor','--cutoff':'cutoff','--max-partners':'maxPartners'};
 for(let i=0;i<args.length;i++){const flag=args[i];if(flag==='--apply'){if(values.apply)throw new Error('DUPLICATE_ARGUMENT');values.apply=true;continue;}const name=names[flag];if(!name||values[name]!==undefined||!args[i+1]||args[i+1].startsWith('--'))throw new Error('INVALID_ARGUMENTS');values[name]=args[++i];}
 const q=z.object({apply:z.boolean(),host:z.string().min(1),database:z.string().min(1),origin:z.url(),scope:z.enum(['REAL','TEST_ONLY']),policy:partnerId,actor:partnerId,cutoff:z.iso.datetime().transform(v=>new Date(v)),maxPartners:z.coerce.number().int().min(1).max(1000)}).strict().parse(values);
 const url=new URL(env.DATABASE_URL??''),origin=new URL(q.origin);partnerId.parse(env.ELI_APPROVER_USER_ID);
 if(!['postgres:','postgresql:'].includes(url.protocol)||url.host!==q.host||decodeURIComponent(url.pathname.slice(1))!==q.database||!['http:','https:'].includes(origin.protocol)||origin.username||origin.password||origin.href!==origin.origin+'/'||origin.origin!==env.APP_URL)throw new Error('TARGET_MISMATCH');
 if(q.scope==='TEST_ONLY'&&env.NODE_ENV==='production')throw new Error('TEST_EVIDENCE_FORBIDDEN');return q;
}
export async function runRankingOperation(client:PrismaClient,args:string[],env:Record<string,string|undefined>):Promise<{mode:string;policyId:string;count:number;id?:string}>{
 const q=rankingCommandInput(args,env),now=new Date();if(+q.cutoff>+now+1000)throw new Error('FUTURE_CUTOFF');
 const count=await client.$transaction(async tx=>{await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');const user=await tx.user.findUnique({where:{id:q.actor},include:{roles:true}});assertPartnerPermission(user,'STAFF','',env.ELI_APPROVER_USER_ID);const [p]=await tx.$queryRaw<{scope:string;cohort:string}[]>`SELECT scope,cohort FROM "RankingPolicyRevision" WHERE id=${q.policy}`;if(!p||p.scope!==q.scope)throw new Error('TARGET_POLICY_MISMATCH');const active=await activeRankingPolicy(tx,q.scope,p.cohort,env.ELI_APPROVER_USER_ID);if(active?.id!==q.policy)throw new Error('ACTIVE_POLICY_REQUIRED');return (await rankingCandidates(tx,p.cohort,q.maxPartners,now)).length;},{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead,timeout:60000});
 if(!q.apply)return {mode:'DRY_RUN',policyId:q.policy,count};const result=await new PartnerRankings(client,{eliUserId:env.ELI_APPROVER_USER_ID,partnerLimit:q.maxPartners}).rebuildRanking(q.actor,q.policy,q.cutoff);return {mode:'APPLIED',policyId:q.policy,...result};
}
