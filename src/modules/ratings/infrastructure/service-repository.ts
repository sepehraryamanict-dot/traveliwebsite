import {Prisma,type PrismaClient,type ServiceReview} from '@prisma/client';
import {z} from 'zod';
import type {ServiceTarget,ServiceReviewView,ServicePublicView} from '../domain/service-types';
import {parseRatingWrite} from '../domain/validation';
import {readServiceTarget,serviceTargetInput} from './service-targets';
import {consumeRatingWriteBudget,type WriteBudgetOptions} from './write-budget';
type Tx=Prisma.TransactionClient;
const idInput=z.string().min(1).max(120);
const listInput=z.object({afterId:idInput.optional(),limit:z.number().int().min(1).max(50).default(20)}).strict();
function targetOf(row:ServiceReview):ServiceTarget{return row.accommodationId?{kind:'STAY',id:row.accommodationId}:row.contentId?{kind:'TOUR',id:row.contentId}:{kind:'EXPERIENCE',id:row.narrativeId!};}
function targetWhere(target:ServiceTarget){return target.kind==='STAY'?{accommodationId:target.id}:target.kind==='TOUR'?{contentId:target.id}:{narrativeId:target.id};}
function view(row:ServiceReview):ServiceReviewView{return {id:row.id,score:row.score,body:row.body,visibility:row.visibility,version:row.version,updatedAt:row.updatedAt,target:targetOf(row)};}
async function actor(tx:Tx,id:string){const row=await tx.user.findUnique({where:{id},include:{roles:true}});if(!row||row.deletedAt)throw new Error('AUTH_REQUIRED');return row;}
async function locked(tx:Tx,actorId:string,id:string,mode:'owner'|'admin'){
 const identity=await tx.serviceReview.findUnique({where:{id},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
 const ids=[...new Set([actorId,identity.userId])].sort();
 await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
 const user=await actor(tx,actorId);
 if(mode==='admin'&&!user.roles.some(role=>['Admin','Super Admin'].includes(role.role)))throw new Error('FORBIDDEN');
 if(mode==='owner'&&identity.userId!==actorId)throw new Error('NOT_FOUND');
 if((await tx.user.findUniqueOrThrow({where:{id:identity.userId}})).deletedAt)throw new Error('NOT_FOUND');
 await tx.$queryRaw`SELECT id FROM "ServiceReview" WHERE id=${id} FOR UPDATE`;
 const row=await tx.serviceReview.findUnique({where:{id}});if(!row||row.userId!==identity.userId)throw new Error('CONFLICT');return row;
}
async function snapshot(tx:Tx,row:ServiceReview,actorId:string,kind:'BASELINE'|'EDIT'|'HIDE'){
 const id=crypto.randomUUID();
 await tx.$executeRaw`INSERT INTO "ServiceReviewRevision" (id,"reviewId",version,score,body,visibility,kind,"sourceUpdatedAt","recordedById") VALUES (${id},${row.id},${row.version},${row.score},${row.body},${row.visibility},${kind},${row.updatedAt} AT TIME ZONE 'UTC',${actorId}) ON CONFLICT ("reviewId",version) DO NOTHING`;
}
/** actorId comes from the server session; roles and ownership are rechecked. */
export class ServiceReviewRepository {
 constructor(private client:PrismaClient,private options:WriteBudgetOptions={}){}
 async create(actorId:string,target:ServiceTarget,input:unknown){
  idInput.parse(actorId);serviceTargetInput.parse(target);const command=parseRatingWrite(input);if(command.expectedVersion!==0)throw new Error('CONFLICT');
  await consumeRatingWriteBudget(this.client,actorId,this.options);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;await actor(tx,actorId);
   if(!await readServiceTarget(tx,target,{lock:true}))throw new Error('UNAVAILABLE');
   if(await tx.serviceReview.findFirst({where:{userId:actorId,...targetWhere(target)}}))throw new Error('CONFLICT');
   const row=await tx.serviceReview.create({data:{userId:actorId,...targetWhere(target),score:command.score,body:command.body}});
   await snapshot(tx,row,actorId,'BASELINE');
   await tx.auditEvent.create({data:{actorId,resourceId:row.id,action:'service-review.created',metadata:{version:1,kind:target.kind}}});return view(row);
  });
 }
 async edit(actorId:string,id:string,input:unknown){
  idInput.parse(actorId);idInput.parse(id);const command=parseRatingWrite(input);await consumeRatingWriteBudget(this.client,actorId,this.options);
  return this.client.$transaction(async tx=>{
   const current=await locked(tx,actorId,id,'owner');if(current.version!==command.expectedVersion)throw new Error('CONFLICT');
   await snapshot(tx,current,actorId,'BASELINE');
   const changed=await tx.serviceReview.updateMany({where:{id,version:command.expectedVersion},data:{score:command.score,...(command.body===undefined?{}:{body:command.body}),version:{increment:1}}});if(changed.count!==1)throw new Error('CONFLICT');
   const row=await tx.serviceReview.findUniqueOrThrow({where:{id}});await snapshot(tx,row,actorId,'EDIT');
   await tx.auditEvent.create({data:{actorId,resourceId:id,action:'service-review.edited',metadata:{version:row.version}}});return view(row);
  });
 }
 async hide(actorId:string,id:string,input:unknown){
  idInput.parse(actorId);idInput.parse(id);const command=z.object({expectedVersion:z.number().int().min(1).max(2147483646),reason:z.string().trim().min(5).max(500)}).strict().parse(input);
  return this.client.$transaction(async tx=>{
   const current=await locked(tx,actorId,id,'admin');if(current.version!==command.expectedVersion)throw new Error('CONFLICT');if(current.visibility==='HIDDEN')return view(current);
   await snapshot(tx,current,actorId,'BASELINE');const row=await tx.serviceReview.update({where:{id},data:{visibility:'HIDDEN',version:{increment:1}}});await snapshot(tx,row,actorId,'HIDE');
   await tx.auditEvent.create({data:{actorId,resourceId:id,action:'service-review.hidden',metadata:{version:row.version,reason:command.reason}}});return view(row);
  });
 }
 async own(actorId:string,id:string){idInput.parse(actorId);idInput.parse(id);return this.client.$transaction(async tx=>{const row=await locked(tx,actorId,id,'owner');return {...view(row),publication:await readServiceTarget(tx,targetOf(row),{lock:false})};});}
 async ownForTarget(actorId:string,target:ServiceTarget){
  idInput.parse(actorId);serviceTargetInput.parse(target);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;await actor(tx,actorId);
   const row=await tx.serviceReview.findFirst({where:{userId:actorId,...targetWhere(target)}});
   return row?view(row):null;
  });
 }
 async history(actorId:string,id:string,options:unknown={}){
  idInput.parse(actorId);idInput.parse(id);const page=z.object({afterVersion:z.number().int().min(0).max(2147483646).default(0),limit:z.number().int().min(1).max(100).default(20)}).strict().parse(options);
  return this.client.$transaction(async tx=>{await locked(tx,actorId,id,'owner');const rows=await tx.serviceReviewRevision.findMany({where:{reviewId:id,version:{gt:page.afterVersion}},orderBy:{version:'asc'},take:page.limit+1,select:{version:true,score:true,body:true,visibility:true,kind:true,sourceUpdatedAt:true,recordedAt:true}});const items=rows.slice(0,page.limit);return {items,nextAfterVersion:rows.length>page.limit?items.at(-1)!.version:null};});
 }
 private async list(actorId:string,options:unknown,admin:boolean){
  idInput.parse(actorId);const page=listInput.parse(options);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;const user=await actor(tx,actorId);
   if(admin&&!user.roles.some(role=>['Admin','Super Admin'].includes(role.role)))throw new Error('FORBIDDEN');
   const rows=await tx.serviceReview.findMany({where:{...(admin?{user:{deletedAt:null}}:{userId:actorId}),...(page.afterId?{id:{gt:page.afterId}}:{})},orderBy:{id:'asc'},take:page.limit+1});
   const items=await Promise.all(rows.slice(0,page.limit).map(async row=>({...view(row),publication:await readServiceTarget(tx,targetOf(row),{lock:false})})));
   return {items,nextAfterId:rows.length>page.limit?items.at(-1)!.id:null};
  });
 }
 listOwn(actorId:string,options:unknown={}){return this.list(actorId,options,false);}
 adminQueue(actorId:string,options:unknown={}){return this.list(actorId,options,true);}
 async publicView(target:ServiceTarget,options:unknown={}):Promise<ServicePublicView>{
  serviceTargetInput.parse(target);const page=z.object({limit:z.number().int().min(1).max(50).default(20)}).strict().parse(options);
  return this.client.$transaction(async tx=>{
   if(!await readServiceTarget(tx,target,{lock:false}))return {status:'unavailable'};
   const where={...targetWhere(target),visibility:'PUBLISHED',user:{deletedAt:null}};
   const aggregate=await tx.serviceReview.aggregate({where,_count:{_all:true},_sum:{score:true},_avg:{score:true}});
   const rows=await tx.serviceReview.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],take:page.limit,select:{id:true,score:true,body:true,createdAt:true}});
   return {status:'ready',summary:{count:aggregate._count._all,sum:String(aggregate._sum.score??0),average:aggregate._avg.score},reviews:rows.map(row=>({...row,createdAt:row.createdAt.toISOString(),trustLabel:'تجربهٔ تأییدنشده'}))};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
}
