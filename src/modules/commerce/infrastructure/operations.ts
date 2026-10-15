import {createHash,randomUUID} from 'node:crypto';
import {Prisma,type PrismaClient} from '@prisma/client';
import {operationCommand,refundRequest,refundReview,refundEligibility,type RefundProvider} from '../domain/operations';
import {shippingAddress,type CheckoutQuote} from '../domain/checkout';
import {fulfillmentTransition} from '../domain/fulfillment';
type Tx=Prisma.TransactionClient;
const include={operation:true,refund:true,items:true,operationEvents:{orderBy:[{createdAt:'asc' as const},{id:'asc' as const}]}};
type Order=Prisma.PhysicalOrderGetPayload<{include:typeof include}>;
function admin(roles:{role:string}[]){return roles.some(row=>['Admin','Super Admin'].includes(row.role));}
async function actor(tx:Tx,id:string,adminOnly=false){const user=await tx.user.findUnique({where:{id},include:{roles:true}});if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');if(adminOnly&&!admin(user.roles))throw new Error('FORBIDDEN');return user;}
async function locked(tx:Tx,actorId:string,orderId:string,mode:'admin'|'owner'|'either'){
 // Identity is immutable. All actor/owner locks share one deterministic order.
 const identity=await tx.physicalOrder.findUnique({where:{id:orderId},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
 const ids=[...new Set([actorId,identity.userId])].sort();
 await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
 const user=await actor(tx,actorId,mode==='admin');
 if(mode==='owner'&&identity.userId!==actorId||mode==='either'&&identity.userId!==actorId&&!admin(user.roles))throw new Error('NOT_FOUND');
 return tx.physicalOrder.findUniqueOrThrow({where:{id:orderId},include});
}
function projection(order:Order,privateAdmin=false){
 const operation=order.operation;
 return {orderId:order.id,number:order.number,admin:privateAdmin?{deliveryEvidence:operation?.deliveryEvidence??null,status:order.status,paymentStatus:order.paymentStatus,amountMinor:order.amountMinor.toString(),currency:order.currency,shipping:shippingAddress.parse(order.shipping),lines:(order.snapshot as unknown as CheckoutQuote).lines}:null,fulfillment:operation?.fulfillment??(order.status==='PAID'||order.paymentStatus==='REFUND_REQUIRED'?'PAID':'AWAITING_PAYMENT'),version:operation?.version??0,carrier:operation?.carrier??null,tracking:operation?.tracking??null,
  refund:order.refund?{id:order.refund.id,status:order.refund.status,version:order.refund.version,amountMinor:order.refund.amountMinor.toString(),currency:order.refund.currency}:null,
  events:order.operationEvents.map(event=>({id:event.id,kind:event.kind,after:event.after,createdAt:event.createdAt.toISOString(),...(privateAdmin?{reason:event.reason,requestId:event.requestId}:{})}))};
}
async function history(tx:Tx,orderId:string,actorId:string,kind:string,before:string,after:string,reason:string){
 const requestId=randomUUID();const event=await tx.physicalOperationEvent.create({data:{orderId,actorId,kind,before,after,reason,requestId}});
 await tx.auditEvent.create({data:{actorId,action:`physical_operation.${kind}`,resourceId:orderId,metadata:{before,after,eventId:event.id,requestId}}});
}
async function saved(tx:Tx,id:string){return projection(await tx.physicalOrder.findUniqueOrThrow({where:{id},include}));}
export class PhysicalOperationsRepository{
 constructor(private client:PrismaClient){}
 async adminList(actorId:string,query=''){
  if(query.length>120)throw new Error('VALIDATION');
  return this.client.$transaction(async tx=>{await actor(tx,actorId,true);const rows=await tx.physicalOrder.findMany({where:query?{number:query.trim()}:undefined,select:{id:true,number:true,status:true,paymentStatus:true,amountMinor:true,currency:true,createdAt:true,operation:{select:{fulfillment:true}},refund:{select:{status:true}}},orderBy:[{createdAt:'desc'},{id:'desc'}],take:100});return rows.map(row=>({...row,amountMinor:row.amountMinor.toString(),createdAt:row.createdAt.toISOString()}));});
 }
 async read(actorId:string,id:string,asAdmin=false){return this.client.$transaction(async tx=>projection(await locked(tx,actorId,id,asAdmin?'admin':'owner'),asAdmin));}
 async move(actorId:string,id:string,input:unknown){
  const command=operationCommand.parse(input);
  return this.client.$transaction(async tx=>{
   const order=await locked(tx,actorId,id,'admin');if(order.status!=='PAID'||order.paymentStatus!=='PAID')throw new Error('INVALID_TRANSITION');
   if(order.refund&&order.refund.status!=='REJECTED')throw new Error('REFUND_BLOCKS_FULFILLMENT');
   const current=order.operation?.fulfillment??'PAID';if((order.operation?.version??0)!==command.expectedVersion)throw new Error('CONFLICT');
   fulfillmentTransition(current,command.next);
   const data={fulfillment:command.next,version:command.expectedVersion+1,...(command.next==='SHIPPED'?{carrier:command.carrier!,tracking:command.tracking!}:{}),...(command.next==='DELIVERED'?{deliveryEvidence:command.evidence!}:{})};
   if(command.next==='SHIPPED'){
    const ids=order.items.map(item=>item.productId).sort();
    await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`);
    await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(ids)}) ORDER BY "productId" FOR UPDATE`);
    for(const item of order.items){if(item.state!=='COMMITTED')throw new Error('INVALID_RESERVATION');await tx.stock.update({where:{productId:item.productId},data:{onHand:{decrement:item.quantity},committed:{decrement:item.quantity},version:{increment:1}}});}
    await tx.physicalOrderItem.updateMany({where:{orderId:id,state:'COMMITTED'},data:{state:'FULFILLED'}});
   }
   if(order.operation)await tx.physicalOrderOperation.update({where:{orderId:id},data});else await tx.physicalOrderOperation.create({data:{orderId:id,...data}});
   await history(tx,id,actorId,'fulfillment',current,command.next,command.reason);return saved(tx,id);
  });
 }
 async requestRefund(actorId:string,id:string,input:unknown){
  const command=refundRequest.parse(input);
  return this.client.$transaction(async tx=>{
   const order=await locked(tx,actorId,id,'either');refundEligibility(order.status,order.paymentStatus,order.operation?.fulfillment??'PAID');
   if(order.refund&&order.refund.status!=='REJECTED')return projection(order);
   if(order.refund&&command.expectedVersion!==order.refund.version)throw new Error('CONFLICT');
   if(order.refund)await tx.physicalRefund.update({where:{orderId:id},data:{status:'REQUESTED',version:{increment:1}}});
   else await tx.physicalRefund.create({data:{orderId:id,amountMinor:order.amountMinor,currency:order.currency,policyVersion:'development-full-before-shipment-v1',provider:order.provider,providerReference:order.providerReference}});
   await history(tx,id,actorId,'refund_request',order.refund?.status??'NONE','REQUESTED',command.reason);return saved(tx,id);
  });
 }
 async reviewRefund(actorId:string,id:string,input:unknown){
  const command=refundReview.parse(input);
  return this.client.$transaction(async tx=>{
   const order=await locked(tx,actorId,id,'admin');const refund=order.refund;if(!refund||refund.version!==command.expectedVersion)throw new Error('CONFLICT');if(refund.status!=='REQUESTED')throw new Error('INVALID_TRANSITION');
   refundEligibility(order.status,order.paymentStatus,order.operation?.fulfillment??'PAID');
   await tx.physicalRefund.update({where:{orderId:id},data:{status:command.decision,version:{increment:1}}});
   await history(tx,id,actorId,'refund_review',refund.status,command.decision,command.reason);return saved(tx,id);
  });
 }
 async executeRefund(actorId:string,id:string,provider:RefundProvider){
  const instruction=await this.client.$transaction(async tx=>{
   const order=await locked(tx,actorId,id,'admin');const refund=order.refund;if(!refund||!['APPROVED','SUCCEEDED'].includes(refund.status))throw new Error('INVALID_TRANSITION');
   if(refund.provider!==provider.name)throw new Error('FORBIDDEN');
   return {alreadyDone:refund.status==='SUCCEEDED',refundId:refund.id,orderId:id,amountMinor:refund.amountMinor.toString(),currency:refund.currency,providerReference:refund.providerReference};
  });
  if(instruction.alreadyDone)return this.read(actorId,id,true);
  const {alreadyDone:_,...command}=instruction;void _;
  // External calls never run while database locks are held. The persisted ID is the provider retry key.
  const result=await provider.execute(command);await this.applyRefund(provider,result.body,result.signature);return this.read(actorId,id,true);
 }
 async applyRefund(provider:RefundProvider,body:string,signature:string){
  const event=provider.verify(body,signature);const payloadHash=createHash('sha256').update(body).digest('hex');
  const identity=await this.client.physicalOrder.findUnique({where:{id:event.orderId},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
  return this.client.$transaction(async tx=>{
   // Financial evidence can settle after deletion; access is never restored.
   await tx.$queryRaw`SELECT id FROM users WHERE id=${identity.userId} FOR NO KEY UPDATE`;
   const order=await tx.physicalOrder.findUniqueOrThrow({where:{id:event.orderId},include});const refund=order.refund;
   if(!refund||refund.id!==event.refundId||refund.provider!==provider.name||refund.providerReference!==event.providerReference||refund.currency!==event.currency||refund.amountMinor.toString()!==event.amountMinor)throw new Error('FORBIDDEN');
   if(refund.status==='SUCCEEDED'){if(refund.payloadHash!==payloadHash||refund.providerEventId!==event.eventId)throw new Error('CONFLICT');return;}
   if(refund.status!=='APPROVED')throw new Error('INVALID_TRANSITION');
   refundEligibility(order.status,order.paymentStatus,order.operation?.fulfillment??'PAID');
   const productIds=[...new Set(order.items.map(item=>item.productId))].sort();
   if(productIds.length){await tx.$queryRaw(Prisma.sql`SELECT id FROM "Product" WHERE id IN (${Prisma.join(productIds)}) ORDER BY id FOR UPDATE`);await tx.$queryRaw(Prisma.sql`SELECT "productId" FROM "Stock" WHERE "productId" IN (${Prisma.join(productIds)}) ORDER BY "productId" FOR UPDATE`);}
   for(const item of order.items)if(item.state==='COMMITTED')await tx.stock.update({where:{productId:item.productId},data:{committed:{decrement:item.quantity},version:{increment:1}}});else if(item.state!=='RELEASED')throw new Error('INVALID_RESERVATION');
   await tx.physicalOrderItem.updateMany({where:{orderId:order.id,state:'COMMITTED'},data:{state:'RELEASED'}});
   await tx.physicalRefund.update({where:{orderId:order.id},data:{status:'SUCCEEDED',version:{increment:1},payloadHash,providerEventId:event.eventId}});
   await history(tx,order.id,identity.userId,'refund_verified','APPROVED','SUCCEEDED','Verified provider full refund');
  });
 }
}
