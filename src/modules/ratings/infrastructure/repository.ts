import {Prisma,type PrismaClient,type ProductRating} from '@prisma/client';
import {z} from 'zod';
import {parseRatingWrite} from '../domain/validation';
import type {RatingSummaries} from '../domain/types';
import {consumeRatingWriteBudget} from './write-budget';

type Tx=Prisma.TransactionClient;
type HistoryItem={version:number;score:number;body:string|null;visibility:string|null;kind:string;sourceUpdatedAt:Date;recordedAt:Date};
const idInput=z.string().min(1).max(120);
const pageInput=z.object({afterVersion:z.number().int().min(0).max(2147483646).default(0),limit:z.number().int().min(1).max(100).default(50)}).strict();
const hideInput=z.object({expectedVersion:z.number().int().min(1).max(2147483646),reason:z.string().trim().min(5).max(500)}).strict();
const listInput=z.object({afterId:idInput.optional(),limit:z.number().int().min(1).max(50).default(20)}).strict();
function lineTitle(snapshot:Prisma.JsonValue){const value=z.object({title:z.string().max(300)}).safeParse(snapshot);return value.success?value.data.title:'کالای خریداری‌شده';}
function delivered(order:{status:string;paymentStatus:string;operation:{fulfillment:string;deliveryEvidence:string|null}|null}){
 // Refund state deliberately does not gate an already delivered purchase (RRR-DEC-013).
 return order.status==='PAID'&&order.paymentStatus==='PAID'&&!!order.operation&&['DELIVERED','COMPLETED'].includes(order.operation.fulfillment)&&!!order.operation.deliveryEvidence?.trim();
}
async function protectedDeliveredProducts(tx:Tx,orderId:string){
 const [schema]=await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"Fulfillment"') IS NOT NULL AS ready`;
 if(!schema.ready)return new Set<string>();
 const rows=await tx.$queryRaw<{productId:string}[]>`SELECT l."productId" FROM "SellerAllocationLine" l JOIN "PhysicalOrder" o ON o.id=l."orderId" WHERE l."orderId"=${orderId} AND o.status='PAID' AND o."paymentStatus"='PAID' AND EXISTS(SELECT 1 FROM "FulfillmentLine" fl JOIN "Fulfillment" f ON f.id=fl."fulfillmentId" WHERE fl."lineId"=l.id AND f.state='DELIVERED' AND f."deliveredAt" IS NOT NULL AND EXISTS(SELECT 1 FROM "FulfillmentEvent" e WHERE e."fulfillmentId"=f.id AND e.kind='DELIVERED'))`;
 return new Set(rows.map(r=>r.productId));
}
function publicRetail(product:{storefront:string;state:string;publishedRevisionId:string|null;publishedAt:Date|null;publishedSlug:string|null}){
 return ['TRAVEL_SHOP','SOUVENIR_SHOP'].includes(product.storefront)&&product.state!=='Archived'&&!!product.publishedRevisionId&&!!product.publishedAt&&!!product.publishedSlug;
}
function view(row:ProductRating){return {id:row.id,score:row.score,body:row.body,visibility:row.visibility,version:row.version,updatedAt:row.updatedAt};}
async function activeActor(tx:Tx,id:string){
 const actor=await tx.user.findUnique({where:{id},include:{roles:true}});
 if(!actor||actor.deletedAt)throw new Error('AUTH_REQUIRED');
 return actor;
}
async function lockedRating(tx:Tx,actorId:string,ratingId:string,mode:'owner'|'admin'){
 const identity=await tx.productRating.findUnique({where:{id:ratingId},select:{userId:true}});
 if(!identity)throw new Error('NOT_FOUND');
 const ids=[...new Set([actorId,identity.userId])].sort();
 await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
 const actor=await activeActor(tx,actorId);
 if(mode==='admin'&&!actor.roles.some(row=>['Admin','Super Admin'].includes(row.role)))throw new Error('FORBIDDEN');
 if(mode==='owner'&&identity.userId!==actorId)throw new Error('NOT_FOUND');
 await tx.$queryRaw`SELECT id FROM "ProductRating" WHERE id=${ratingId} FOR UPDATE`;
 const row=await tx.productRating.findUnique({where:{id:ratingId}});
 if(!row)throw new Error('NOT_FOUND');
 if(row.userId!==identity.userId)throw new Error('CONFLICT');
 if((await tx.user.findUniqueOrThrow({where:{id:row.userId},select:{deletedAt:true}})).deletedAt)throw new Error('NOT_FOUND');
 return row;
}
async function snapshot(tx:Tx,row:ProductRating,actorId:string,kind:'BASELINE'|'EDIT'|'HIDE'){
 const id=crypto.randomUUID();
 if(kind==='BASELINE'){
  await tx.$executeRaw`INSERT INTO "ProductRatingRevision" (id,"ratingId",version,score,body,visibility,kind,"sourceUpdatedAt","recordedById") VALUES (${id},${row.id},${row.version},${row.score},${row.body},${row.visibility},${kind},(${row.updatedAt} AT TIME ZONE 'UTC'),${actorId}) ON CONFLICT ("ratingId",version) DO NOTHING`;
 }else{
  await tx.$executeRaw`INSERT INTO "ProductRatingRevision" (id,"ratingId",version,score,body,visibility,kind,"sourceUpdatedAt","recordedById") VALUES (${id},${row.id},${row.version},${row.score},${row.body},${row.visibility},${kind},(${row.updatedAt} AT TIME ZONE 'UTC'),${actorId})`;
 }
}

/** Internal application boundary. actorId MUST come from a server session guard, not client payload. */
export class ProductRatingRepository {
 private clock:()=>Date;
 private writeLimit:number;
 private windowMs:number;
 constructor(private client:PrismaClient,options:{clock?:()=>Date;writeLimit?:number;windowMs?:number}={}){
  this.clock=options.clock??(()=>new Date());
  this.writeLimit=z.number().int().min(1).max(1000).parse(options.writeLimit??20);
  this.windowMs=z.number().int().min(1000).max(3600000).parse(options.windowMs??60000);
 }
 private async consumeWriteBudget(actorId:string){
  await consumeRatingWriteBudget(this.client,actorId,{clock:this.clock,writeLimit:this.writeLimit,windowMs:this.windowMs});
 }
 async edit(actorId:string,ratingId:string,input:unknown){
  idInput.parse(actorId);idInput.parse(ratingId);const command=parseRatingWrite(input);
  await this.consumeWriteBudget(actorId);
  return this.client.$transaction(async tx=>{
   const current=await lockedRating(tx,actorId,ratingId,'owner');
   if(current.version!==command.expectedVersion)throw new Error('CONFLICT');
   await snapshot(tx,current,actorId,'BASELINE');
   const changed=await tx.productRating.updateMany({where:{id:ratingId,version:command.expectedVersion},data:{score:command.score,...(command.body===undefined?{}:{body:command.body}),version:{increment:1}}});
   if(changed.count!==1)throw new Error('CONFLICT');
   const row=await tx.productRating.findUniqueOrThrow({where:{id:ratingId}});
   await snapshot(tx,row,actorId,'EDIT');
   await tx.auditEvent.create({data:{actorId,action:'rating.edited',resourceId:ratingId,metadata:{previousVersion:current.version,version:row.version}}});
   return view(row);
  });
 }
 async hide(actorId:string,ratingId:string,input:unknown){
  idInput.parse(actorId);idInput.parse(ratingId);const command=hideInput.parse(input);
  return this.client.$transaction(async tx=>{
   const current=await lockedRating(tx,actorId,ratingId,'admin');
   if(current.version!==command.expectedVersion)throw new Error('CONFLICT');
   if(current.visibility==='HIDDEN')return view(current);
   await snapshot(tx,current,actorId,'BASELINE');
   const row=await tx.productRating.update({where:{id:ratingId},data:{visibility:'HIDDEN',version:{increment:1}}});
   await snapshot(tx,row,actorId,'HIDE');
   await tx.auditEvent.create({data:{actorId,action:'rating.hidden',resourceId:ratingId,metadata:{previousVersion:current.version,version:row.version,reason:command.reason}}});
   return view(row);
  });
 }
 async history(actorId:string,ratingId:string,options:unknown={}){
  idInput.parse(actorId);idInput.parse(ratingId);const page=pageInput.parse(options);
  return this.client.$transaction(async tx=>{
   await lockedRating(tx,actorId,ratingId,'owner');
   const rows=await tx.$queryRaw<HistoryItem[]>`SELECT version,score,body,visibility,kind,"sourceUpdatedAt","recordedAt" FROM "ProductRatingRevision" WHERE "ratingId"=${ratingId} AND version>${page.afterVersion} ORDER BY version ASC LIMIT ${page.limit+1}`;
   const items=rows.slice(0,page.limit);
   return {items,nextAfterVersion:rows.length>page.limit?items.at(-1)!.version:null};
  });
 }
 async createForPurchase(actorId:string,orderId:string,productId:string,input:unknown){
  idInput.parse(actorId);idInput.parse(orderId);idInput.parse(productId);const command=parseRatingWrite(input);
  if(command.expectedVersion!==0)throw new Error('CONFLICT');
  await this.consumeWriteBudget(actorId);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;await activeActor(tx,actorId);
   const order=await tx.physicalOrder.findFirst({where:{id:orderId,userId:actorId},include:{operation:true,items:{where:{productId}}}});
   if(!order||order.items.length!==1)throw new Error('NOT_FOUND');
   await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${productId} FOR SHARE`;
   const product=await tx.product.findUnique({where:{id:productId}});
   if(!product||!publicRetail(product))throw new Error('UNAVAILABLE');
   const protectedProducts=await protectedDeliveredProducts(tx,orderId);
   if((!delivered(order)||order.items[0].state!=='FULFILLED')&&!protectedProducts.has(productId))throw new Error('NOT_DELIVERED');
   if(await tx.productRating.findUnique({where:{qualifyingOrderId_productId:{qualifyingOrderId:orderId,productId}}}))throw new Error('CONFLICT');
   const row=await tx.productRating.create({data:{userId:actorId,productId,qualifyingOrderId:orderId,score:command.score,body:command.body,visibility:'PUBLISHED'}});
   await tx.auditEvent.create({data:{actorId,action:'rating.created',resourceId:row.id,metadata:{version:1,policy:'RRR-DEC-002/004/013'}}});
   return view(row);
  });
 }
 async purchase(actorId:string,orderId:string){
  idInput.parse(actorId);idInput.parse(orderId);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;await activeActor(tx,actorId);
   const order=await tx.physicalOrder.findFirst({where:{id:orderId,userId:actorId},include:{operation:true,items:{orderBy:{productId:'asc'}}}});
   if(!order)throw new Error('NOT_FOUND');
   const ratings=await tx.productRating.findMany({where:{qualifyingOrderId:orderId,userId:actorId}});
   const products=await tx.product.findMany({where:{id:{in:order.items.map(line=>line.productId)}}});
   const protectedProducts=await protectedDeliveredProducts(tx,orderId);
   return {number:order.number,entries:order.items.map(line=>{
    const review=ratings.find(row=>row.productId===line.productId);
    const product=products.find(row=>row.id===line.productId);
    const supported=!!product&&publicRetail(product),eligible=(delivered(order)&&line.state==='FULFILLED')||protectedProducts.has(line.productId);
    return {productId:line.productId,title:lineTitle(line.snapshot),review:review?view(review):null,canCreate:!review&&supported&&eligible,reason:review?'ALREADY_REVIEWED':!supported?'UNAVAILABLE':!eligible?'NOT_DELIVERED':null};
   })};
  });
 }
 async own(actorId:string,ratingId:string){
  idInput.parse(actorId);idInput.parse(ratingId);
  return this.client.$transaction(async tx=>{const row=await lockedRating(tx,actorId,ratingId,'owner');const line=await tx.physicalOrderItem.findUniqueOrThrow({where:{orderId_productId:{orderId:row.qualifyingOrderId,productId:row.productId}},select:{snapshot:true}});return {...view(row),productId:row.productId,title:lineTitle(line.snapshot)};});
 }
 async listOwn(actorId:string,options:unknown={}){
  idInput.parse(actorId);const page=listInput.parse(options);
  return this.client.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;await activeActor(tx,actorId);
   const rows=await tx.productRating.findMany({where:{userId:actorId,...(page.afterId?{id:{gt:page.afterId}}:{})},include:{line:{select:{snapshot:true}}},orderBy:{id:'asc'},take:page.limit+1});
   const items=rows.slice(0,page.limit).map(row=>({...view(row),productId:row.productId,title:lineTitle(row.line.snapshot)}));
   return {items,nextAfterId:rows.length>page.limit?items.at(-1)!.id:null};
  });
 }
 async adminQueue(actorId:string,options:unknown={}){
  idInput.parse(actorId);const page=listInput.parse(options);
  return this.client.$transaction(async tx=>{
   const actor=await activeActor(tx,actorId);if(!actor.roles.some(row=>['Admin','Super Admin'].includes(row.role)))throw new Error('FORBIDDEN');
   const rows=await tx.productRating.findMany({where:{user:{deletedAt:null},...(page.afterId?{id:{gt:page.afterId}}:{})},include:{line:{select:{snapshot:true}}},orderBy:{id:'asc'},take:page.limit+1});
   const items=rows.slice(0,page.limit).map(row=>({...view(row),title:lineTitle(row.line.snapshot)}));
   return {items,nextAfterId:rows.length>page.limit?items.at(-1)!.id:null};
  });
 }
 /** One statement/snapshot for the list and its mean; no owner/order/moderation fields escape. */
 async publicView(productId:string,options:unknown={}){
  idInput.parse(productId);
  const page=z.object({limit:z.number().int().min(1).max(50).default(20)}).strict().parse(options);
  type Row={count:number;sum:string;average:number|null;items:{id:string;score:number;body:string|null;createdAt:string}[]};
  const [row]=await this.client.$queryRaw<Row[]>`WITH eligible AS MATERIALIZED (
   SELECT r.id,r.score,r.body,r."createdAt" FROM "ProductRating" r
   JOIN users u ON u.id=r."userId"
   JOIN "Product" p ON p.id=r."productId"
   WHERE r."productId"=${productId} AND r.visibility='PUBLISHED' AND u."deletedAt" IS NULL
    AND p."publishedRevisionId" IS NOT NULL AND p.storefront IN ('TRAVEL_SHOP','SOUVENIR_SHOP')
  ) SELECT count(*)::int AS count,COALESCE(sum(score),0)::text AS sum,avg(score)::double precision AS average,
   COALESCE((SELECT jsonb_agg(to_jsonb(page)) FROM (
    SELECT id,score,body,to_char("createdAt",'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "createdAt"
    FROM eligible ORDER BY "createdAt" DESC,id DESC LIMIT ${page.limit}
   ) page),'[]'::jsonb) AS items FROM eligible`;
  return {summary:{count:row.count,sum:row.sum,average:row.average},items:row.items};
 }
 async summaries(input:unknown):Promise<RatingSummaries>{
  const ids=[...new Set(z.array(idInput).max(500).parse(input))];
  const byProductId:Record<string,{count:number;sum:string;average:number|null}>=Object.fromEntries(ids.map(id=>[id,{count:0,sum:'0',average:null}]));
  if(!ids.length)return {status:'ready',byProductId};
  const rows=await this.client.$queryRaw<{productId:string;count:number;sum:string;average:number|null}[]>(Prisma.sql`SELECT r."productId",count(*)::int AS count,sum(r.score)::text AS sum,avg(r.score)::double precision AS average
   FROM "ProductRating" r JOIN users u ON u.id=r."userId" JOIN "Product" p ON p.id=r."productId"
   WHERE r."productId" IN (${Prisma.join(ids)}) AND r.visibility='PUBLISHED' AND u."deletedAt" IS NULL
    AND p."publishedRevisionId" IS NOT NULL AND p.storefront IN ('TRAVEL_SHOP','SOUVENIR_SHOP') GROUP BY r."productId"`);
  for(const {productId,...summary} of rows)byProductId[productId]=summary;
  return {status:'ready',byProductId};
 }
}
