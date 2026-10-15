import {createHash,randomUUID} from 'node:crypto';
import {Prisma,type PrismaClient} from '@prisma/client';
import {photoConfirmCommand,photoDigest,photoQuote,assertPhotoRefund,type PhotoQuote} from '../../gallery/commerce-domain';
import {publishedPhoto} from '../../gallery/photo-offers';
import {photoActor,lockPhotoUsers,photoAudit,type PhotoTx} from '../../gallery/photo-locks';
import {hasEntitlementIn} from '../../membership/infrastructure';
import type {CommerceFinancialPolicy} from '../domain/pricing';
import {historyCursor,readHistoryCursor,historyPageSize} from '../domain/history-cursor';
import {refundRequest,refundReview,type RefundProvider} from '../domain/operations';
import type {PaymentProvider} from '../../payments/port';
import {money} from '../../payments/money';

export const photoOrderInclude={license:true,refund:true,offer:{select:{galleryItemId:true}}} as const;
type SavedPhotoOrder=Prisma.PhotoOrderGetPayload<{include:typeof photoOrderInclude}>;
const json=(value:unknown)=>value as Prisma.InputJsonValue;
export function photoOrderView(order:SavedPhotoOrder){
 const quote=order.snapshot as unknown as PhotoQuote;const {originalMediaId:_,...definition}=quote.definition;void _;
 return {id:order.id,number:order.number,galleryItemId:order.offer.galleryItemId,offerId:order.offerId,definition,licenseType:quote.licenseType,deliveryPolicy:quote.deliveryPolicy,status:order.status,paymentStatus:order.paymentStatus,subtotalMinor:order.subtotalMinor.toString(),taxMinor:order.taxMinor.toString(),amountMinor:order.amountMinor.toString(),currency:order.currency,policyVersion:order.policyVersion,createdAt:order.createdAt.toISOString(),expiresAt:order.expiresAt.toISOString(),
  license:order.license?{id:order.license.id,status:order.license.status,acquiredAt:order.license.acquiredAt.toISOString(),firstDownloadedAt:order.license.firstDownloadedAt?.toISOString()??null}:null,
  refund:order.refund?{id:order.refund.id,status:order.refund.status,version:order.refund.version,amountMinor:order.refund.amountMinor.toString(),currency:order.refund.currency,policyVersion:order.refund.policyVersion}:null};
}
export type PhotoOrderView=ReturnType<typeof photoOrderView>;
/** Caller holds owner lock. Privacy uses all=true; no inventory or membership is altered. */
export async function closePendingPhotoOrders(tx:PhotoTx,userId:string,now:Date,all=false){
 const rows=await tx.photoOrder.findMany({where:{userId,status:'PENDING',...(all?{}:{expiresAt:{lte:now}})},select:{id:true},orderBy:{id:'asc'}});
 for(const row of rows){const after=all?'CANCELED':'EXPIRED';await tx.photoOrder.update({where:{id:row.id},data:{status:after}});await photoAudit(tx,userId,'photo_order.closed',row.id,{before:'PENDING',after});}return rows.length;
}
export class PhotoCheckoutRepository{
 constructor(private client:PrismaClient,private policy:CommerceFinancialPolicy,private clock:()=>Date=()=>new Date()){}
 private async owned(tx:PhotoTx,userId:string,id:string){const order=await tx.photoOrder.findFirst({where:{id,userId},include:photoOrderInclude});if(!order)throw new Error('NOT_FOUND');return order;}
 private async active(tx:PhotoTx,userId:string,offerId:string){return tx.photoOrder.findFirst({where:{userId,offerId,license:{status:'ACTIVE'}},include:photoOrderInclude});}
 private async reviewed(tx:PhotoTx,userId:string,offerId:string){
  const photo=await publishedPhoto(tx,offerId);if(!await hasEntitlementIn(tx,userId,photo.requiredEntitlement,this.clock()))throw new Error('FORBIDDEN');
  const quote=photoQuote(photo.id,photo.revisionId,photo.definition,this.policy);return {quote,digest:photoDigest(quote)};
 }
 async review(userId:string,offerId:string){return this.client.$transaction(async tx=>{
  await photoActor(tx,userId);await closePendingPhotoOrders(tx,userId,this.clock());const active=await this.active(tx,userId,offerId);
  if(active){const quote=active.snapshot as unknown as PhotoQuote;return {quote,digest:photoDigest(quote),ownedOrderId:active.id};}
  return {...await this.reviewed(tx,userId,offerId),ownedOrderId:null};
 });}
 async confirm(userId:string,offerId:string,input:unknown){
  const command=photoConfirmCommand.parse(input),requestHash=createHash('sha256').update(JSON.stringify({offerId,...command})).digest('hex');
  return this.client.$transaction(async tx=>{
   await photoActor(tx,userId);const existing=await tx.photoOrder.findUnique({where:{userId_idempotencyKey:{userId,idempotencyKey:command.idempotencyKey}},include:photoOrderInclude});
   if(existing){if(existing.requestHash!==requestHash)throw new Error('CONFLICT');return photoOrderView(existing);}
   await closePendingPhotoOrders(tx,userId,this.clock());const active=await this.active(tx,userId,offerId);if(active)return photoOrderView(active);
   const reviewed=await this.reviewed(tx,userId,offerId);if(reviewed.digest!==command.quoteDigest)throw new Error('CONFLICT');
   const pending=await tx.photoOrder.findFirst({where:{userId,offerId,status:'PENDING'},include:photoOrderInclude});
   if(pending){if(photoDigest(pending.snapshot as unknown as PhotoQuote)!==command.quoteDigest)throw new Error('PENDING_ORDER_EXISTS');return photoOrderView(pending);}
   const id=randomUUID(),now=this.clock(),q=reviewed.quote;
   const order=await tx.photoOrder.create({data:{id,number:`PHO-${id.replaceAll('-','').toUpperCase()}`,userId,offerId,revisionId:q.revisionId,originalMediaId:q.definition.originalMediaId,idempotencyKey:command.idempotencyKey,requestHash,snapshot:json(q),subtotalMinor:BigInt(q.subtotalMinor),taxMinor:BigInt(q.taxMinor),amountMinor:BigInt(q.amountMinor),currency:q.currency,policyVersion:q.policyVersion,provider:'local',providerReference:`local:${id}`,createdAt:now,expiresAt:new Date(now.getTime()+15*60000)},include:photoOrderInclude});
   await photoAudit(tx,userId,'photo_order.created',id,{before:'NONE',after:'PENDING',amountMinor:q.amountMinor,currency:q.currency,revisionId:q.revisionId});return photoOrderView(order);
  });
 }
 async read(userId:string,id:string){return this.client.$transaction(async tx=>{await photoActor(tx,userId);await closePendingPhotoOrders(tx,userId,this.clock());return photoOrderView(await this.owned(tx,userId,id));});}
 async page(userId:string,cursor?:string|null,licensesOnly=false){return this.client.$transaction(async tx=>{
  await photoActor(tx,userId);const after=readHistoryCursor(cursor);await closePendingPhotoOrders(tx,userId,this.clock());
  const where:Prisma.PhotoOrderWhereInput={userId,...(licensesOnly?{license:{isNot:null}}:{}),...(after?{OR:[{createdAt:{lt:after.at}},{createdAt:after.at,id:{lt:after.id}}]}:{})};
  const rows=await tx.photoOrder.findMany({where,include:photoOrderInclude,orderBy:[{createdAt:'desc'},{id:'desc'}],take:historyPageSize+1});const items=rows.slice(0,historyPageSize),last=items.at(-1);
  return {items:items.map(photoOrderView),nextCursor:rows.length>historyPageSize&&last?historyCursor(last.createdAt,last.id):null};
 });}
 async list(userId:string){return (await this.page(userId)).items;}
 async licensePage(userId:string,cursor?:string|null){return this.page(userId,cursor,true);}
 async licenses(userId:string){return (await this.licensePage(userId)).items;}
 async cancel(userId:string,id:string){return this.client.$transaction(async tx=>{await photoActor(tx,userId);const order=await this.owned(tx,userId,id);if(order.status==='CANCELED')return;if(order.status!=='PENDING')throw new Error('INVALID_TRANSITION');await tx.photoOrder.update({where:{id},data:{status:'CANCELED'}});await photoAudit(tx,userId,'photo_order.closed',id,{before:'PENDING',after:'CANCELED'});});}
 async settle(provider:PaymentProvider,raw:string,signature:string){
  const event=provider.verify(raw,signature),payloadHash=createHash('sha256').update(raw).digest('hex');const identity=await this.client.photoOrder.findUnique({where:{id:event.orderId},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
  return this.client.$transaction(async tx=>{
   const owner=await photoActor(tx,identity.userId,false,true);const previous=await tx.photoPaymentEvent.findUnique({where:{provider_eventId:{provider:provider.name,eventId:event.eventId}}});if(previous){if(previous.payloadHash!==payloadHash)throw new Error('CONFLICT');return {replayed:true};}
   let order=await this.owned(tx,identity.userId,event.orderId);
   if(order.provider!==provider.name||order.providerReference!==event.providerReference||money(event.amountMinor,event.currency,order.currency)!==order.amountMinor)throw new Error('FORBIDDEN');
   await tx.photoPaymentEvent.create({data:{orderId:order.id,provider:provider.name,eventId:event.eventId,payloadHash,outcome:event.outcome}});
   if(order.status==='PAID')return {replayed:false};
   if(order.status==='PENDING'&&this.clock()>=order.expiresAt){await tx.photoOrder.update({where:{id:order.id},data:{status:'EXPIRED'}});order={...order,status:'EXPIRED'};}
   if(event.outcome==='success'){
    const existing=await this.active(tx,order.userId,order.offerId);
    if(order.status!=='PENDING'||owner.deletedAt||existing){await tx.photoOrder.update({where:{id:order.id},data:{status:order.status==='PENDING'?'CANCELED':order.status,paymentStatus:'REFUND_REQUIRED'}});await photoAudit(tx,order.userId,'photo_payment.compensation_required',order.id,{after:'REFUND_REQUIRED'});}
    else{await tx.photoOrder.update({where:{id:order.id},data:{status:'PAID',paymentStatus:'PAID'}});const license=await tx.photoLicense.create({data:{orderId:order.id,userId:order.userId,offerId:order.offerId,acquiredAt:this.clock()}});await photoAudit(tx,order.userId,'photo_license.granted',order.id,{before:'NONE',after:'ACTIVE',licenseId:license.id});}
   }else if(order.status==='PENDING')await tx.photoOrder.update({where:{id:order.id},data:{status:'FAILED',paymentStatus:'FAILED'}});
   await photoAudit(tx,order.userId,`photo_payment.verified_${event.outcome}`,order.id,{provider:provider.name,eventId:event.eventId});return {replayed:false};
  });
 }
 private async managed(tx:PhotoTx,actorId:string,id:string,adminOnly=false){
  const identity=await tx.photoOrder.findUnique({where:{id},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
  await lockPhotoUsers(tx,[actorId,identity.userId]);const actor=await photoActor(tx,actorId,adminOnly);
  if(!adminOnly&&identity.userId!==actorId&&!actor.roles.some(row=>['Admin','Super Admin'].includes(row.role)))throw new Error('NOT_FOUND');return this.owned(tx,identity.userId,id);
 }
 async adminRead(actorId:string,id:string){return this.client.$transaction(async tx=>{
  const order=await this.managed(tx,actorId,id,true);const events=await tx.auditEvent.findMany({where:{resourceId:id,action:{startsWith:'photo_'}},select:{id:true,actorId:true,action:true,metadata:true,createdAt:true},orderBy:[{createdAt:'desc'},{id:'desc'}],take:100});
  return {...photoOrderView(order),events:events.map(row=>({...row,createdAt:row.createdAt.toISOString()}))};
 });}
 async adminList(actorId:string,query=''){return this.client.$transaction(async tx=>{
  await photoActor(tx,actorId,true);if(query.length>120)throw new Error('VALIDATION');const number=query.trim();const rows=await tx.photoOrder.findMany({where:number?{number}:undefined,select:{id:true,number:true,amountMinor:true,currency:true,status:true,paymentStatus:true,createdAt:true,refund:{select:{status:true}}},orderBy:[{createdAt:'desc'},{id:'desc'}],take:100});return rows.map(row=>({...row,amountMinor:row.amountMinor.toString(),createdAt:row.createdAt.toISOString()}));
 });}
 async requestRefund(actorId:string,id:string,input:unknown){
  const command=refundRequest.parse(input);return this.client.$transaction(async tx=>{
   const order=await this.managed(tx,actorId,id);assertPhotoRefund({status:order.status,paymentStatus:order.paymentStatus,firstDownloadedAt:order.license?.firstDownloadedAt??null});
   if(order.refund&&order.refund.status!=='REJECTED')return photoOrderView(order);
   if(order.refund&&order.refund.version!==command.expectedVersion)throw new Error('CONFLICT');
   if(order.refund)await tx.photoRefund.update({where:{orderId:id},data:{status:'REQUESTED',version:{increment:1}}});
   else await tx.photoRefund.create({data:{orderId:id,amountMinor:order.amountMinor,currency:order.currency,policyVersion:'development-photo-before-delivery-v1',provider:order.provider,providerReference:order.providerReference}});
   await photoAudit(tx,actorId,'photo_refund.requested',id,{before:order.refund?.status??'NONE',after:'REQUESTED',reason:command.reason});return photoOrderView(await this.owned(tx,order.userId,id));
  });
 }
 async reviewRefund(actorId:string,id:string,input:unknown){
  const command=refundReview.parse(input);return this.client.$transaction(async tx=>{
   const order=await this.managed(tx,actorId,id,true);const refund=order.refund;if(!refund||refund.version!==command.expectedVersion)throw new Error('CONFLICT');if(refund.status!=='REQUESTED')throw new Error('INVALID_TRANSITION');
   assertPhotoRefund({status:order.status,paymentStatus:order.paymentStatus,firstDownloadedAt:order.license?.firstDownloadedAt??null});
   await tx.photoRefund.update({where:{orderId:id},data:{status:command.decision,version:{increment:1}}});await photoAudit(tx,actorId,'photo_refund.reviewed',id,{before:'REQUESTED',after:command.decision,reason:command.reason});return photoOrderView(await this.owned(tx,order.userId,id));
  });
 }
 async executeRefund(actorId:string,id:string,provider:RefundProvider){
  const instruction=await this.client.$transaction(async tx=>{const order=await this.managed(tx,actorId,id,true),refund=order.refund;if(!refund||!['APPROVED','SUCCEEDED'].includes(refund.status))throw new Error('INVALID_TRANSITION');if(refund.provider!==provider.name)throw new Error('FORBIDDEN');return {alreadyDone:refund.status==='SUCCEEDED',refundId:refund.id,orderId:id,amountMinor:refund.amountMinor.toString(),currency:refund.currency,providerReference:refund.providerReference};});
  const {alreadyDone,...command}=instruction;if(!alreadyDone){const result=await provider.execute(command);await this.applyRefund(provider,result.body,result.signature);}return this.adminRead(actorId,id);
 }
 async applyRefund(provider:RefundProvider,body:string,signature:string){
  const event=provider.verify(body,signature),payloadHash=createHash('sha256').update(body).digest('hex');const identity=await this.client.photoOrder.findUnique({where:{id:event.orderId},select:{userId:true}});if(!identity)throw new Error('NOT_FOUND');
  return this.client.$transaction(async tx=>{
   await photoActor(tx,identity.userId,false,true);const order=await this.owned(tx,identity.userId,event.orderId),refund=order.refund;
   if(!refund||refund.id!==event.refundId||refund.provider!==provider.name||refund.providerReference!==event.providerReference||refund.amountMinor.toString()!==event.amountMinor||refund.currency!==event.currency)throw new Error('FORBIDDEN');
   if(refund.status==='SUCCEEDED'){if(refund.payloadHash!==payloadHash||refund.providerEventId!==event.eventId)throw new Error('CONFLICT');return;}
   if(refund.status!=='APPROVED')throw new Error('INVALID_TRANSITION');assertPhotoRefund({status:order.status,paymentStatus:order.paymentStatus,firstDownloadedAt:order.license?.firstDownloadedAt??null});
   if(order.license?.status==='ACTIVE')await tx.photoLicense.update({where:{id:order.license.id},data:{status:'REVOKED',revokedAt:this.clock()}});
   await tx.photoRefund.update({where:{orderId:order.id},data:{status:'SUCCEEDED',version:{increment:1},providerEventId:event.eventId,payloadHash}});await photoAudit(tx,order.userId,'photo_refund.verified',order.id,{before:'APPROVED',after:'SUCCEEDED'});
  });
 }
}
