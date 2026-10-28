import {Prisma,type PrismaClient} from '@prisma/client';
import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {canonicalJSON,publicPartnerProfile} from '../../partners/domain/publication';
import {partnerId,requestKeyInput} from '../../partners/domain/validation';
import {allocateQuote,apportion,protectionPolicy} from '../../settlements/domain/policy';
import {bounded} from '../../settlements/domain/money';
import {shippingAddress,checkoutCommand} from '../domain/checkout';
import {requiresExperienceLink} from '../domain/retail-eligibility';
import {readPublishedNarrativesUncached} from '../../narrative/infrastructure/published';
import {availabilities} from './eligibility';

type Tx=Prisma.TransactionClient;
const selection=z.array(z.object({productId:partnerId,quantity:z.number().int().min(1).max(99)}).strict()).min(1).max(100).refine(rows=>new Set(rows.map(r=>r.productId)).size===rows.length);
const commandInput=z.object({lines:selection,quoteDigest:z.string().regex(/^[a-f0-9]{64}$/),requestKey:requestKeyInput,shipping:shippingAddress}).strict();
const hash=(value:unknown)=>createHash('sha256').update(canonicalJSON(value)).digest('hex');
type Supply={productId:string;productRevisionId:string;listingRevisionId:string;partnerId:string;profileRevisionId:string;ownerId:string;approverId:string;partnerSnapshot:unknown};
async function supplies(tx:Tx,ids:string[],now:Date){if(!ids.length)return [];return tx.$queryRaw<Supply[]>(Prisma.sql`SELECT v."productId",v."productRevisionId",v."listingRevisionId",v."partnerId",v."profileRevisionId",p."ownerId",a."actorId" AS "approverId",r.definition AS "partnerSnapshot" FROM "PartnerLiveSupply" v JOIN "PartnerProfile" p ON p.id=v."partnerId" JOIN "PartnerProfileRevision" r ON r.id=v."profileRevisionId" JOIN "PartnerListingApproval" a ON a."revisionId"=v."listingRevisionId" WHERE v.kind='PRODUCT' AND v."productId" IN (${Prisma.join(ids)}) AND (v."expiresAt" IS NULL OR v."expiresAt">(${now}::timestamptz AT TIME ZONE 'UTC'))`);}

export class ProtectedOrders {
 constructor(private client:PrismaClient,private clock:()=>Date=()=>new Date()){}
 private async lockParticipants(tx:Tx,userId:string,ids:string[]){
  const initial=await supplies(tx,ids,this.clock()),users=[...new Set([userId,...initial.flatMap(r=>[r.ownerId,r.approverId])])].sort();
  await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(users)}) ORDER BY id FOR NO KEY UPDATE`);
  const buyer=await tx.user.findUnique({where:{id:userId}});if(!buyer||buyer.deletedAt)throw new Error('AUTH_REQUIRED');
  const partners=[...new Set(initial.map(r=>r.partnerId))].sort();
  if(partners.length)await tx.$queryRaw(Prisma.sql`SELECT id FROM "PartnerProfile" WHERE id IN (${Prisma.join(partners)}) ORDER BY id FOR UPDATE`);
  return {users,partners};
 }
 private async reviewed(tx:Tx,lines:z.infer<typeof selection>,policyRevisionId:string,locked:{users:string[];partners:string[]}){
  const [revision]=await tx.$queryRaw<{scope:string;state:string;definition:unknown;version:number}[]>`SELECT scope,state,definition,version FROM "ProtectionPolicyRevision" WHERE id=${policyRevisionId} FOR SHARE`;
  if(!revision||revision.state!=='ACTIVE')throw new Error('ACTIVE_POLICY_REQUIRED');
  if(revision.scope==='REAL')throw new Error('REAL_PROVIDER_UNAVAILABLE');
  if(revision.scope!=='TEST_ONLY'||process.env.NODE_ENV==='production')throw new Error('TEST_POLICY_FORBIDDEN');
  const policy=protectionPolicy.parse(revision.definition);
  await tx.$queryRaw`SELECT id FROM "Narrative" WHERE kind='JOURNEY' ORDER BY id FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "Narrative" WHERE kind='EXPERIENCE' ORDER BY id FOR UPDATE`;
  const ids=lines.map(r=>r.productId).sort();
  await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`);
  await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(ids)}) ORDER BY "productId" FOR UPDATE`);
  const live=await supplies(tx,ids,this.clock()),products=await tx.product.findMany({where:{id:{in:ids}},select:{id:true,storefront:true,stock:true}}),available=await availabilities(tx,ids,policy.currency);
  const narratives=products.some(p=>requiresExperienceLink(p.storefront))?await readPublishedNarrativesUncached('EXPERIENCE',tx):[],linked=new Set(narratives.flatMap(n=>n.links.filter(l=>l.kind==='product').map(l=>l.id)));
  const items=lines.map(line=>{
   const supply=live.find(s=>s.productId===line.productId),product=products.find(p=>p.id===line.productId),approved=available.get(line.productId)?.product;
   if(!supply||!product||!approved?.unitPriceMinor||approved.currency!==policy.currency||supply.productRevisionId!==approved.publishedRevisionId||(requiresExperienceLink(product.storefront)&&!linked.has(product.id)))throw new Error('NOT_SELLABLE');
   if(!locked.partners.includes(supply.partnerId)||!locked.users.includes(supply.ownerId)||!locked.users.includes(supply.approverId))throw new Error('CONFLICT');
   if(!product.stock||line.quantity>product.stock.onHand-product.stock.reserved-product.stock.committed)throw new Error('INSUFFICIENT_STOCK');
   const {href:_,...snapshot}=approved;void _;
   return {...snapshot,quantity:line.quantity,lineTotalMinor:bounded(BigInt(approved.unitPriceMinor)*BigInt(line.quantity)).toString(),partnerId:supply.partnerId,profileRevisionId:supply.profileRevisionId,listingRevisionId:supply.listingRevisionId,partnerSnapshot:publicPartnerProfile.parse(supply.partnerSnapshot)};
  });
  const grouped=new Map<string,bigint>();for(const item of items)grouped.set(item.partnerId,(grouped.get(item.partnerId)??0n)+BigInt(item.lineTotalMinor));
  const totals=allocateQuote([...grouped].map(([id,sub])=>({id,subtotalMinor:sub.toString()})),policy);
  // Zero-value allocations need a separate free-order contract, not a fake payment.
  if(totals.allocations.some(a=>BigInt(a.amountMinor)===0n))throw new Error('ZERO_PAYABLE_UNSUPPORTED');
  const quote={...totals,policyVersion:policyRevisionId,policyRevisionVersion:revision.version,lines:items};
  return {quote,policy,digest:hash({quote,policy})};
 }
 async review(userId:string,input:unknown,policyRevisionId:string){
  partnerId.parse(userId);partnerId.parse(policyRevisionId);const lines=selection.parse(input).sort((a,b)=>a.productId<b.productId?-1:1);
  return this.client.$transaction(async tx=>{const locks=await this.lockParticipants(tx,userId,lines.map(l=>l.productId));const {policy:_,...result}=await this.reviewed(tx,lines,policyRevisionId,locks);void _;return result;});
 }
 async confirmProtectedOrder(userId:string,input:unknown,policyRevisionId:string){
  partnerId.parse(userId);partnerId.parse(policyRevisionId);const command=commandInput.parse(input);command.lines.sort((a,b)=>a.productId<b.productId?-1:1);const payloadHash=hash([policyRevisionId,command]);
  return this.confirmCommand(userId,command,policyRevisionId,payloadHash);
 }
 async reviewCart(userId:string,policyRevisionId:string){
  partnerId.parse(userId);partnerId.parse(policyRevisionId);
  const initial=await this.client.cart.findUnique({where:{userId},include:{items:true}});
  return this.client.$transaction(async tx=>{const locks=await this.lockParticipants(tx,userId,initial?.items.map(i=>i.productId)??[]),cart=await tx.cart.findUnique({where:{userId},include:{items:true}});if(!cart?.items.length)throw new Error('EMPTY_CART');const lines=selection.parse(cart.items.map(i=>({productId:i.productId,quantity:i.quantity}))),{policy,...result}=await this.reviewed(tx,lines,policyRevisionId,locks);return {...result,cartVersion:cart.version,reservationMs:policy.reservationMs};});
 }
 async confirmCart(userId:string,input:unknown,policyRevisionId:string){
  partnerId.parse(userId);partnerId.parse(policyRevisionId);const command=checkoutCommand.parse(input),cart=await this.client.cart.findUnique({where:{userId},include:{items:true}}),prior=await this.client.physicalOrder.findUnique({where:{userId_idempotencyKey:{userId,idempotencyKey:command.idempotencyKey}},select:{snapshot:true}});
  const priorLines=(prior?.snapshot as {lines?:unknown}|undefined)?.lines,rawLines=priorLines??cart?.items.map(i=>({productId:i.productId,quantity:i.quantity}))??[];
  if(!Array.isArray(rawLines)||!rawLines.length)throw new Error('CONFLICT');
  const selected=selection.parse((rawLines as {productId:string;quantity:number}[]).map(i=>({productId:i.productId,quantity:i.quantity}))).sort((a,b)=>a.productId<b.productId?-1:1);
  return this.confirmCommand(userId,{lines:selected,quoteDigest:command.quoteDigest,requestKey:command.idempotencyKey,shipping:command.shipping},policyRevisionId,hash(['protected.cart',policyRevisionId,command]),command.cartVersion);
 }
 private async confirmCommand(userId:string,command:z.infer<typeof commandInput>,policyRevisionId:string,payloadHash:string,cartVersion?:number){
  return this.client.$transaction(async tx=>{
   const locks=await this.lockParticipants(tx,userId,command.lines.map(l=>l.productId));
   const [prior]=await tx.$queryRaw<{payloadHash:string;result:{id:string;amountMinor:string}}[]>`SELECT "payloadHash",result FROM "ProtectedCommand" WHERE "actorId"=${userId} AND "requestKey"=${command.requestKey}`;
   if(prior){if(prior.payloadHash!==payloadHash)throw new Error('IDEMPOTENCY_CONFLICT');return prior.result;}
   const cart=cartVersion===undefined?null:await tx.cart.findUnique({where:{userId},include:{items:{orderBy:{productId:'asc'}}}});if(cartVersion!==undefined&&(!cart||cart.version!==cartVersion||canonicalJSON(cart.items.map(i=>({productId:i.productId,quantity:i.quantity})))!==canonicalJSON(command.lines)))throw new Error('CONFLICT');
   const {quote,policy,digest}=await this.reviewed(tx,command.lines,policyRevisionId,locks);if(digest!==command.quoteDigest)throw new Error('CONFLICT');
   const now=this.clock(),id=randomUUID(),number='TRV-'+id.replaceAll('-','').toUpperCase(),expiresAt=new Date(+now+policy.reservationMs);
   await tx.$executeRaw`INSERT INTO "PhysicalOrder" (id,number,"userId","idempotencyKey","requestHash",snapshot,shipping,"subtotalMinor","taxMinor","shippingMinor","discountMinor","amountMinor",currency,"policyVersion",provider,"providerReference","expiresAt","createdAt") VALUES (${id},${number},${userId},${command.requestKey},${payloadHash},${JSON.stringify(quote)}::jsonb,${JSON.stringify(command.shipping)}::jsonb,${BigInt(quote.subtotalMinor)},${BigInt(quote.taxMinor)},${BigInt(quote.shippingMinor)},${BigInt(quote.discountMinor)},${BigInt(quote.amountMinor)},${quote.currency},${policyRevisionId},'local',${'local:'+id},(${expiresAt}::timestamptz AT TIME ZONE 'UTC'),(${now}::timestamptz AT TIME ZONE 'UTC'))`;
   await tx.$executeRaw`INSERT INTO "ProtectedOrder" ("orderId","policyRevisionId","policySnapshot") VALUES (${id},${policyRevisionId},${JSON.stringify(policy)}::jsonb)`;
   for(const line of quote.lines){
    await tx.physicalOrderItem.create({data:{orderId:id,productId:line.productId,quantity:line.quantity,snapshot:line as Prisma.InputJsonValue}});
    await tx.stock.update({where:{productId:line.productId},data:{reserved:{increment:line.quantity},version:{increment:1}}});
   }
   for(const allocation of quote.allocations){
    const allocationId=randomUUID(),lines=quote.lines.filter(l=>l.partnerId===allocation.id),first=lines[0],gross=apportion(BigInt(allocation.amountMinor),lines.map(l=>({id:l.productId,weight:BigInt(l.lineTotalMinor)}))),partner=apportion(BigInt(allocation.partnerMinor),[...gross].map(([id,weight])=>({id,weight})));
    const reserve=BigInt(allocation.partnerMinor)>0n?apportion(BigInt(allocation.reserveMinor),[...partner].map(([id,weight])=>({id,weight}))):new Map(lines.map(l=>[l.productId,0n]));
    await tx.$executeRaw`INSERT INTO "SellerAllocation" (id,"orderId","partnerId","profileRevisionId","partnerSnapshot",currency,"amountMinor","partnerMinor","platformMinor","reserveMinor","financialSnapshot") VALUES (${allocationId},${id},${allocation.id},${first.profileRevisionId},${JSON.stringify(first.partnerSnapshot)}::jsonb,${quote.currency},${BigInt(allocation.amountMinor)},${BigInt(allocation.partnerMinor)},${BigInt(allocation.platformMinor)},${BigInt(allocation.reserveMinor)},${JSON.stringify(allocation)}::jsonb)`;
    for(const line of lines)await tx.$executeRaw`INSERT INTO "SellerAllocationLine" (id,"allocationId","orderId","productId","listingRevisionId",quantity,"amountMinor","partnerMinor","platformMinor","reserveMinor") VALUES (${randomUUID()},${allocationId},${id},${line.productId},${line.listingRevisionId},${line.quantity},${gross.get(line.productId)!},${partner.get(line.productId)!},${gross.get(line.productId)!-partner.get(line.productId)!},${reserve.get(line.productId)!})`;
   }
   const result={id,number,amountMinor:quote.amountMinor,currency:quote.currency,expiresAt:expiresAt.toISOString()};
   await tx.$executeRaw`INSERT INTO "ProtectedCommand" ("actorId","requestKey","payloadHash","orderId",result) VALUES (${userId},${command.requestKey},${payloadHash},${id},${JSON.stringify(result)}::jsonb)`;
   await tx.$executeRaw`INSERT INTO "ProtectedEvent" (id,"orderId","actorId",action,metadata) VALUES (${randomUUID()},${id},${userId},'CONFIRMED','{}'::jsonb)`;
   if(cart){await tx.cartItem.deleteMany({where:{cartId:cart.id}});await tx.cart.update({where:{id:cart.id},data:{version:{increment:1}}});}
   return result;
  });
 }
}
