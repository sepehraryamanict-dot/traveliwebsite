import {createHash,randomUUID} from 'node:crypto';
import {Prisma,type PrismaClient} from '@prisma/client';
import {checkoutCommand,quoteDigest,requestDigest,shippingAddress,type CheckoutQuote} from '../domain/checkout';
import {quoteCart,type CommerceFinancialPolicy} from '../domain/pricing';
import {availabilities} from './eligibility';
import type {PaymentProvider} from '../../payments/port';
import {money} from '../../payments/money';
import {historyCursor,readHistoryCursor,historyPageSize} from '../domain/history-cursor';
import {initializeProtectedPayment} from './shipments';
import {postVerifiedBuyerPayment} from '../../settlements/infrastructure/repository';

type Tx=Prisma.TransactionClient;
type SavedOrder=Prisma.PhysicalOrderGetPayload<{include:{items:true}}>;
const json=(value:unknown)=>value as Prisma.InputJsonValue;
async function lockOwner(tx:Tx,userId:string,allowDeleted=false){
 // Serialize owner mutations while allowing CMS/audit foreign-key KEY SHARE locks.
 await tx.$queryRaw`SELECT id FROM users WHERE id=${userId} FOR NO KEY UPDATE`;
 const user=await tx.user.findUnique({where:{id:userId}});if(!user||(!allowDeleted&&user.deletedAt))throw new Error('AUTH_REQUIRED');
}
async function lockStocks(tx:Tx,ids:string[]){
 const sorted=[...new Set(ids)].sort();if(!sorted.length)return;
 await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(sorted)}) ORDER BY id FOR UPDATE`);
 await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(sorted)}) ORDER BY "productId" FOR UPDATE`);
}
async function release(tx:Tx,order:SavedOrder,status:'CANCELED'|'EXPIRED'|'FAILED'){
 if(order.status!=='PENDING')return;
 for(const item of order.items){if(item.state!=='RESERVED')throw new Error('INVALID_RESERVATION');await tx.stock.update({where:{productId:item.productId},data:{reserved:{decrement:item.quantity},version:{increment:1}}});}
 await tx.physicalOrderItem.updateMany({where:{orderId:order.id,state:'RESERVED'},data:{state:'RELEASED'}});
 await tx.physicalOrder.update({where:{id:order.id},data:{status,...(status==='FAILED'?{paymentStatus:'FAILED'}:{})}});
 await tx.auditEvent.create({data:{actorId:order.userId,action:`physical_order.${status.toLowerCase()}`,resourceId:order.id}});
}
/** Caller owns the user's row lock. Used by privacy deletion without nested transactions. */
export async function releasePendingPhysicalOrders(tx:Tx,userId:string,now:Date,all=false){
 const orders=await tx.physicalOrder.findMany({where:{userId,status:'PENDING',...(all?{}:{expiresAt:{lte:now}})},include:{items:true},orderBy:{id:'asc'}});
 await lockStocks(tx,orders.flatMap(order=>order.items.map(item=>item.productId)));
 for(const order of orders)await release(tx,order,all?'CANCELED':'EXPIRED');return orders.length;
}
function view(order:SavedOrder){
 const quote=order.snapshot as unknown as CheckoutQuote;
 return {id:order.id,number:order.number,status:order.status,paymentStatus:order.paymentStatus,currency:order.currency,subtotalMinor:order.subtotalMinor.toString(),discountMinor:order.discountMinor.toString(),taxMinor:order.taxMinor.toString(),shippingMinor:order.shippingMinor.toString(),amountMinor:order.amountMinor.toString(),policyVersion:order.policyVersion,createdAt:order.createdAt.toISOString(),expiresAt:order.expiresAt.toISOString(),shipping:shippingAddress.parse(order.shipping),lines:quote.lines};
}
export type PhysicalOrderView=ReturnType<typeof view>;
export class PhysicalCheckoutRepository{
 constructor(private client:PrismaClient,private policy:CommerceFinancialPolicy,private clock:()=>Date=()=>new Date()){}
 private async reviewed(tx:Tx,userId:string){
  // Shared ordering with Narrative publication/withdrawal: parent before child.
  await tx.$queryRaw`SELECT id FROM "Narrative" WHERE kind='JOURNEY' ORDER BY id FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "Narrative" WHERE kind='EXPERIENCE' ORDER BY id FOR UPDATE`;
  const cart=await tx.cart.findUnique({where:{userId},include:{items:{orderBy:{productId:'asc'}}}});if(!cart?.items.length)throw new Error('EMPTY_CART');
  await lockStocks(tx,cart.items.map(item=>item.productId));
  const available=await availabilities(tx,cart.items.map(item=>item.productId),this.policy.settlementCurrency,{allowManaged:false});
  const lines=cart.items.map(item=>{const entry=available.get(item.productId);if(!entry?.canAdd||!entry.product?.unitPriceMinor)throw new Error('NOT_SELLABLE');if(item.quantity>entry.maxQuantity)throw new Error('INSUFFICIENT_STOCK');const {href:_,...product}=entry.product;void _;return {...product,quantity:item.quantity};});
  const quote=quoteCart(lines,this.policy);return {cartVersion:cart.version,cartId:cart.id,quote,digest:quoteDigest(quote,cart.version)};
 }
 async review(userId:string){return this.client.$transaction(async tx=>{await lockOwner(tx,userId);const {cartId:_,...result}=await this.reviewed(tx,userId);void _;return result;});}
 async confirm(userId:string,input:unknown){
  const command=checkoutCommand.parse(input);const requestHash=requestDigest(command);
  return this.client.$transaction(async tx=>{
   await lockOwner(tx,userId);
   const existing=await tx.physicalOrder.findUnique({where:{userId_idempotencyKey:{userId,idempotencyKey:command.idempotencyKey}},include:{items:true}});
   if(existing){if(existing.requestHash!==requestHash)throw new Error('CONFLICT');return view(existing);}
   const reviewed=await this.reviewed(tx,userId);if(reviewed.cartVersion!==command.cartVersion||reviewed.digest!==command.quoteDigest)throw new Error('CONFLICT');
   const now=this.clock();const id=randomUUID();const quote=reviewed.quote;
   const order=await tx.physicalOrder.create({data:{id,number:`TRV-${id.replaceAll('-','').toUpperCase()}`,userId,idempotencyKey:command.idempotencyKey,requestHash,snapshot:json(quote),shipping:json(command.shipping),subtotalMinor:BigInt(quote.subtotalMinor),taxMinor:BigInt(quote.taxMinor),shippingMinor:BigInt(quote.shippingMinor),amountMinor:BigInt(quote.amountMinor),currency:quote.currency,policyVersion:quote.policyVersion,provider:'local',providerReference:`local:${id}`,createdAt:now,expiresAt:new Date(now.getTime()+15*60000),items:{create:quote.lines.map(line=>({productId:line.productId,quantity:line.quantity,snapshot:json(line)}))}},include:{items:true}});
   for(const line of quote.lines)await tx.stock.update({where:{productId:line.productId},data:{reserved:{increment:line.quantity},version:{increment:1}}});
   await tx.cartItem.deleteMany({where:{cartId:reviewed.cartId}});await tx.cart.update({where:{id:reviewed.cartId},data:{version:{increment:1}}});
   await tx.auditEvent.create({data:{actorId:userId,action:'physical_order.created',resourceId:id,metadata:{number:order.number,currency:quote.currency,amountMinor:quote.amountMinor,policyVersion:quote.policyVersion}}});return view(order);
  });
 }
 async list(userId:string){return this.client.$transaction(async tx=>{await lockOwner(tx,userId);await releasePendingPhysicalOrders(tx,userId,this.clock());return (await tx.physicalOrder.findMany({where:{userId},include:{items:true},orderBy:[{createdAt:'desc'},{id:'desc'}],take:100})).map(view);});}
 async page(userId:string,cursor?:string|null){return this.client.$transaction(async tx=>{
  await lockOwner(tx,userId);const after=readHistoryCursor(cursor);await releasePendingPhysicalOrders(tx,userId,this.clock());
  const rows=await tx.physicalOrder.findMany({where:{userId,...(after?{OR:[{createdAt:{lt:after.at}},{createdAt:after.at,id:{lt:after.id}}]}:{})},include:{items:true},orderBy:[{createdAt:'desc'},{id:'desc'}],take:historyPageSize+1});const items=rows.slice(0,historyPageSize),last=items.at(-1);return {items:items.map(view),nextCursor:rows.length>historyPageSize&&last?historyCursor(last.createdAt,last.id):null};
 });}
 async read(userId:string,id:string){return this.client.$transaction(async tx=>{await lockOwner(tx,userId);const order=await tx.physicalOrder.findFirst({where:{id,userId},include:{items:true}});if(!order)throw new Error('NOT_FOUND');if(order.status==='PENDING'&&this.clock()>=order.expiresAt){await lockStocks(tx,order.items.map(item=>item.productId));await release(tx,order,'EXPIRED');return view({...order,status:'EXPIRED'});}return view(order);});}
 async cancel(userId:string,id:string){return this.client.$transaction(async tx=>{await lockOwner(tx,userId);const order=await tx.physicalOrder.findFirst({where:{id,userId},include:{items:true}});if(!order)throw new Error('NOT_FOUND');if(order.status==='CANCELED')return;if(order.status!=='PENDING')throw new Error('INVALID_TRANSITION');await lockStocks(tx,order.items.map(item=>item.productId));await release(tx,order,'CANCELED');});}
 async expire(){
  const now=this.clock();const users=await this.client.physicalOrder.findMany({where:{status:'PENDING',expiresAt:{lte:now}},select:{userId:true},distinct:['userId'],take:100,orderBy:{userId:'asc'}});let count=0;
  for(const {userId} of users)count+=await this.client.$transaction(async tx=>{await lockOwner(tx,userId,true);return releasePendingPhysicalOrders(tx,userId,now);});return count;
 }
 async settle(provider:PaymentProvider,raw:string,signature:string){
  const event=provider.verify(raw,signature);const payloadHash=createHash('sha256').update(raw).digest('hex');
  const identity=await this.client.physicalOrder.findUnique({where:{id:event.orderId},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
  return this.client.$transaction(async tx=>{
   await lockOwner(tx,identity.userId,true);
   const previous=await tx.physicalPaymentEvent.findUnique({where:{provider_eventId:{provider:provider.name,eventId:event.eventId}}});if(previous){if(previous.payloadHash!==payloadHash)throw new Error('CONFLICT');return {replayed:true};}
   const order=await tx.physicalOrder.findUniqueOrThrow({where:{id:event.orderId},include:{items:true}});
   if(order.provider!==provider.name||order.providerReference!==event.providerReference||money(event.amountMinor,event.currency,order.currency)!==order.amountMinor)throw new Error('FORBIDDEN');
   await lockStocks(tx,order.items.map(item=>item.productId));
   const verified=await tx.physicalPaymentEvent.create({data:{provider:provider.name,eventId:event.eventId,payloadHash,orderId:order.id,outcome:event.outcome}});
   if(order.status==='PAID')return {replayed:false};
   const now=this.clock();const expired=order.status==='PENDING'&&now>=order.expiresAt;
   if(expired)await release(tx,order,'EXPIRED');
   if(event.outcome==='success'){
    if(order.status!=='PENDING'||expired){await tx.physicalOrder.update({where:{id:order.id},data:{paymentStatus:'REFUND_REQUIRED'}});await postVerifiedBuyerPayment(tx,order.id,verified.id,true);await tx.auditEvent.create({data:{actorId:order.userId,action:'physical_payment.refund_required',resourceId:order.id}});}
    else{for(const item of order.items){if(item.state!=='RESERVED')throw new Error('INVALID_RESERVATION');await tx.stock.update({where:{productId:item.productId},data:{reserved:{decrement:item.quantity},committed:{increment:item.quantity},version:{increment:1}}});}await tx.physicalOrderItem.updateMany({where:{orderId:order.id,state:'RESERVED'},data:{state:'COMMITTED'}});await tx.physicalOrder.update({where:{id:order.id},data:{status:'PAID',paymentStatus:'PAID'}});await initializeProtectedPayment(tx,order.id,now);}
   }else if(order.status==='PENDING'&&!expired)await release(tx,order,'FAILED');
   if(event.outcome==='success'&&order.status==='PENDING'&&!expired)await postVerifiedBuyerPayment(tx,order.id,verified.id);
   await tx.auditEvent.create({data:{actorId:order.userId,action:`physical_payment.verified_${event.outcome}`,resourceId:order.id}});return {replayed:false};
  });
 }
}
