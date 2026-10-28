import {Prisma,type PrismaClient} from '@prisma/client';
import {z} from 'zod';
import {FinanceAuthority,requireFinance} from './finance-authority';
import {ProtectedCases} from '../../commerce/infrastructure/returns';
import {ProtectedShipments} from '../../commerce/infrastructure/shipments';
import {SellerPayouts,type PayoutProvider} from './payouts';
import {RefundTransfers,type RefundTransferProvider} from './refund-transfers';
import {SettlementEligibility} from './eligibility';
import {allocationBalances} from './repository';
import {partnerId,requestKeyInput,expectedVersionInput} from '../../partners/domain/validation';
import {assertEli} from '../../ratings/domain/editorial';
type Options={eliUserId?:string;provider?:PayoutProvider&RefundTransferProvider};
type AllocationRow={id:string;orderId:string;partnerId:string;state:string;version:number;currency:string;amountMinor:string};
type PayoutRow={id:string;allocationId:string;state:string;version:number;currency:string;amountMinor:string};
async function authorize(tx:Prisma.TransactionClient,id:string,eliId:string|undefined,mode:'OWNER'|'ELI'|'FINANCE'|'OPERATOR'){
 partnerId.parse(id);const ids=[...new Set([id,...(eliId?[eliId]:[])])].sort();await tx.$queryRaw(Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR NO KEY UPDATE`);
 const u=await tx.user.findUnique({where:{id}});if(!u||u.deletedAt)throw new Error('AUTH_REQUIRED');
 if(mode==='ELI')assertEli(id,eliId);if(mode==='FINANCE')await requireFinance(tx,id,eliId);
 if(mode==='OPERATOR'&&id!==eliId&&!await tx.roleAssignment.findFirst({where:{userId:id,role:{in:['Admin','Super Admin']}}}))throw new Error('FORBIDDEN');
}
export class ProtectedCommerceUI {
 constructor(private client:PrismaClient,private options:Options={}){}
 async ready(){const [r]=await this.client.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"SellerPayout"') IS NOT NULL AND to_regclass('"ProtectedRecoveryReceipt"') IS NOT NULL AND to_regclass('"FulfillmentUnit"') IS NOT NULL AND to_regclass('"SettlementRiskAdjustment"') IS NOT NULL AS ready`;return r.ready;}
 async operatorShipments(actorId:string,page=1){z.number().int().min(1).max(100000).parse(page);return this.client.$transaction(async tx=>{await authorize(tx,actorId,this.options.eliUserId,'OPERATOR');const items=await tx.$queryRaw<{id:string;allocationId:string;state:string;version:number;carrier:string;tracking:string}[]>`SELECT id,"allocationId",state,version,carrier,tracking FROM "Fulfillment" ORDER BY "createdAt" DESC,id LIMIT 30 OFFSET ${(page-1)*30}`;const allocations=await tx.$queryRaw<{id:string;state:string;partnerState:string}[]>`SELECT a.id,a.state,p.state AS "partnerState" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN "PhysicalOrder" o ON o.id=a."orderId" WHERE o."paymentStatus"='PAID' AND a.state IN ('AWAITING_ACCEPTANCE','ACCEPTED') ORDER BY a."createdAt",a.id LIMIT 30 OFFSET ${(page-1)*30}`;return {items,allocations,page};});}
 async financeCases(actorId:string,page=1){z.number().int().min(1).max(100000).parse(page);return this.client.$transaction(async tx=>{
  await authorize(tx,actorId,this.options.eliUserId,'FINANCE');const items=await tx.$queryRaw<{id:string;kind:string;state:string;version:number}[]>`SELECT id,kind,state,version FROM "ProtectedCase" ORDER BY "createdAt" DESC,id LIMIT 30 OFFSET ${(page-1)*30}`;
  const lateOrders=await tx.$queryRaw<{id:string;number:string}[]>`SELECT o.id,o.number FROM "PhysicalOrder" o JOIN "LedgerTransaction" t ON t."orderId"=o.id AND t.kind='PAYMENT_LATE' WHERE EXISTS(SELECT 1 FROM "SellerAllocationLine" l WHERE l."orderId"=o.id AND l.quantity>(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN'))) ORDER BY o."createdAt",o.id LIMIT 30 OFFSET ${(page-1)*30}`;
  const unfulfilled=await tx.$queryRaw<{id:string;number:string;state:string}[]>`SELECT a.id,o.number,a.state FROM "SellerAllocation" a JOIN "PhysicalOrder" o ON o.id=a."orderId" WHERE a.state IN ('REJECTED','ACCEPTANCE_EXPIRED') AND o."paymentStatus"='PAID' AND EXISTS(SELECT 1 FROM "SellerAllocationLine" l WHERE l."allocationId"=a.id AND l.quantity>(SELECT count(*) FROM "ProtectedCaseUnit" u JOIN "ProtectedCase" c ON c.id=u."caseId" WHERE u."lineId"=l.id AND c.state NOT IN ('REJECTED','WITHDRAWN'))) ORDER BY a."createdAt",a.id LIMIT 30 OFFSET ${(page-1)*30}`;
  return {items,lateOrders,unfulfilled,page};
 });}
 async payoutQueue(actorId:string,page=1){z.number().int().min(1).max(100000).parse(page);return this.client.$transaction(async tx=>{
  await authorize(tx,actorId,this.options.eliUserId,'ELI');
  const items=await tx.$queryRaw<PayoutRow[]>`SELECT id,"allocationId",state,version,currency,"amountMinor"::text AS "amountMinor" FROM "SellerPayout" ORDER BY "createdAt" DESC,id LIMIT 30 OFFSET ${(page-1)*30}`;
  const allocations=await tx.$queryRaw<AllocationRow[]>`SELECT id,"orderId","partnerId",state,version,currency,"amountMinor"::text AS "amountMinor" FROM "SellerAllocation" ORDER BY "createdAt" DESC,id LIMIT 30 OFFSET ${(page-1)*30}`;
  const controls=await tx.$queryRaw<{partnerId:string;version:number}[]>`SELECT "partnerId",version FROM "SettlementControl" ORDER BY "partnerId" LIMIT 100`;
  const users=await tx.$queryRaw<{id:string;name:string;version:number;enabled:boolean}[]>`SELECT u.id,u.name,COALESCE(f.version,0)::int AS version,COALESCE(f.enabled,false) AS enabled FROM users u LEFT JOIN LATERAL (SELECT version,enabled FROM "FinanceAuthorityRevision" WHERE "userId"=u.id ORDER BY version DESC LIMIT 1) f ON true WHERE u."deletedAt" IS NULL ORDER BY u.id LIMIT 30 OFFSET ${(page-1)*30}`;
  return {items,allocations,controls,users,page};
 });}
 async sellerOrders(actorId:string,page=1){z.number().int().min(1).max(100000).parse(page);return this.client.$transaction(async tx=>{await authorize(tx,actorId,this.options.eliUserId,'OWNER');const items=await tx.$queryRaw<AllocationRow[]>`SELECT a.id,a."orderId",a."partnerId",a.state,a.version,a.currency,a."amountMinor"::text AS "amountMinor" FROM "SellerAllocation" a JOIN "PartnerProfile" p ON p.id=a."partnerId" WHERE p."ownerId"=${actorId} ORDER BY a."createdAt" DESC,a.id LIMIT 30 OFFSET ${(page-1)*30}`;return {items,page};});}
 async sellerSettlements(actorId:string,page=1){const orders=await this.sellerOrders(actorId,page);return {...orders,items:await Promise.all(orders.items.map(async a=>({
  ...a,balance:await allocationBalances(this.client,actorId,a.id),
  payouts:await this.client.$queryRaw<PayoutRow[]>`SELECT s.id,s."allocationId",s.state,s.version,s.currency,s."amountMinor"::text AS "amountMinor" FROM "SellerPayout" s JOIN "SellerAllocation" a ON a.id=s."allocationId" JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN users u ON u.id=p."ownerId" AND u."deletedAt" IS NULL WHERE s."allocationId"=${a.id} AND p."ownerId"=${actorId} ORDER BY s."createdAt" DESC,s.id LIMIT 30`,
  cases:await this.client.$queryRaw<{id:string;version:number;state:string;kind:string}[]>`SELECT c.id,c.version,c.state,c.kind FROM "ProtectedCase" c WHERE EXISTS(SELECT 1 FROM "ProtectedCaseUnit" unit JOIN "SellerAllocation" a ON a.id=unit."allocationId" JOIN "PartnerProfile" p ON p.id=a."partnerId" JOIN users u ON u.id=p."ownerId" AND u."deletedAt" IS NULL WHERE unit."caseId"=c.id AND unit."allocationId"=${a.id} AND p."ownerId"=${actorId}) ORDER BY c."createdAt" DESC,c.id LIMIT 100`,
 })))};}
 async buyerOrder(actorId:string,id:string){partnerId.parse(id);return this.client.$transaction(async tx=>{
  await authorize(tx,actorId,this.options.eliUserId,'OWNER');const order=await tx.physicalOrder.findFirst({where:{id,userId:actorId},select:{id:true,number:true}});if(!order)throw new Error('NOT_FOUND');
  const lines=await tx.$queryRaw<{id:string;productId:string;quantity:number}[]>`SELECT id,"productId",quantity FROM "SellerAllocationLine" WHERE "orderId"=${id} ORDER BY id`;
  const cases=await tx.$queryRaw<{id:string;state:string;version:number;kind:string}[]>`SELECT id,state,version,kind FROM "ProtectedCase" WHERE "orderId"=${id} AND "userId"=${actorId} ORDER BY "createdAt" DESC,id LIMIT 100`;
  const shipments=await tx.$queryRaw<{id:string;state:string;version:number;carrier:string;tracking:string}[]>`SELECT f.id,f.state,f.version,f.carrier,f.tracking FROM "Fulfillment" f JOIN "SellerAllocation" a ON a.id=f."allocationId" WHERE a."orderId"=${id} ORDER BY f."createdAt",f.id LIMIT 100`;
  return {order,lines,cases,shipments};
 });}
 async financeDetail(actorId:string,id:string){const detail=await new ProtectedCases(this.client,this.options).read(actorId,id,true);const intents=await this.client.$queryRaw<{id:string;state:string;amountMinor:string;currency:string;jobId:string|null}[]>`SELECT i.id,i.state,i."amountMinor"::text AS "amountMinor",i.currency,j.id AS "jobId" FROM "ProtectedRefundIntent" i LEFT JOIN LATERAL (SELECT id FROM "ProtectedRefundJob" WHERE "intentId"=i.id ORDER BY generation DESC LIMIT 1) j ON true WHERE i."caseId"=${id} ORDER BY i.id`;const stock=await this.client.$queryRaw<{state:string}[]>`SELECT state FROM "ProtectedReturnStock" WHERE "caseId"=${id}`;return {...detail,intents,stock};}
}
export async function runProtectedCommand(client:PrismaClient,actorId:string,data:FormData,options:Options={}){
 // Independent budget transaction deliberately counts rejected business commands.
 await client.$transaction(async tx=>{
  partnerId.parse(actorId);await tx.$queryRaw`SELECT id FROM users WHERE id=${actorId} FOR NO KEY UPDATE`;
  const user=await tx.user.findUnique({where:{id:actorId},select:{deletedAt:true}});if(!user||user.deletedAt)throw new Error('AUTH_REQUIRED');
  const [budget]=await tx.$queryRaw<{windowStartedAt:Date;attempts:number}[]>`SELECT "windowStartedAt",attempts FROM "ProtectedWriteBudget" WHERE "userId"=${actorId}`;
  const now=new Date(),reset=!budget||+now-+budget.windowStartedAt>=60000;if(!reset&&budget.attempts>=20)throw new Error('RATE_LIMITED');
  await tx.$executeRaw`INSERT INTO "ProtectedWriteBudget" ("userId","windowStartedAt",attempts) VALUES (${actorId},(${now}::timestamptz AT TIME ZONE 'UTC'),1) ON CONFLICT ("userId") DO UPDATE SET "windowStartedAt"=${reset?now:budget.windowStartedAt}::timestamptz AT TIME ZONE 'UTC',attempts=${reset?1:budget.attempts+1}`;
 });
 const intent=z.enum(['accept','reject','tracking','operator.accept','operator.tracking','carrier','receipt','dispute','return','late.case','unfulfilled.case','withdraw','returnTracking','seller.response','case.approve','case.reject','return.receipt','return.inspect.accept','return.inspect.reject','stock.restock','stock.dispose','refund.authorize','refund.enqueue','refund.run','refund.retry','recovery.receipt','payout.candidate','payout.approve','payout.run','available.release','reserve.release','risk.reconcile','risk.consume','destination','finance.grant']).parse(data.get('intent'));
 const id=partnerId.parse(data.get('id')),key=requestKeyInput.parse(data.get('requestKey')),version=expectedVersionInput.parse(Number(data.get('version'))),text=(name:string)=>String(data.get(name)??''),reason=text('reason');
 const shipments=new ProtectedShipments(client,options),cases=new ProtectedCases(client,options),eligibility=new SettlementEligibility(client,options),payouts=new SellerPayouts(client,{...options,providerName:options.provider?.name??'local-protected-transfer'}),refunds=new RefundTransfers(client,{...options,providerName:options.provider?.name??'local-protected-transfer'});
 switch(intent){
  case 'accept':return shipments.acceptAllocation(actorId,id,version,key);
  case 'reject':return shipments.rejectAllocation(actorId,id,version,key);
  case 'tracking':return shipments.submitTracking(actorId,id,version,{carrier:text('carrier'),tracking:text('tracking'),lines:JSON.parse(text('lines'))},key);
  case 'operator.accept':return shipments.acceptAllocationByOperator(actorId,id,version,reason,key);
  case 'operator.tracking':return shipments.submitTrackingByOperator(actorId,id,version,{carrier:text('carrier'),tracking:text('tracking'),lines:JSON.parse(text('lines'))},reason,key);
  case 'carrier':return shipments.reviewCarrierEvidence(actorId,id,version,{kind:text('kind'),proof:reason},key);
  case 'receipt':return shipments.confirmReceipt(actorId,id,version,key);
  case 'dispute':case 'return':return cases[intent==='return'?'openReturn':'openDispute'](actorId,id,[{lineId:text('lineId'),quantity:Number(text('quantity'))}],reason,key);
  case 'late.case':return cases.openLatePaymentCase(actorId,id,reason,key);
  case 'unfulfilled.case':return cases.openUnfulfilledAllocationCase(actorId,id,reason,key);
  case 'withdraw':return cases.withdraw(actorId,id,version,reason,key);
  case 'returnTracking':return cases.submitReturnTracking(actorId,id,version,{carrier:text('carrier'),tracking:text('tracking')},key);
  case 'seller.response':return cases.respondSeller(actorId,id,text('allocationId'),version,reason,key);
  case 'case.approve':case 'case.reject':return cases.decide(actorId,id,version,intent==='case.approve'?'APPROVE':'REJECT',reason,key);
  case 'return.receipt':return cases.confirmReturnedReceipt(actorId,id,version,reason,key);
  case 'return.inspect.accept':case 'return.inspect.reject':return cases.inspectReturn(actorId,id,version,intent==='return.inspect.accept'?'ACCEPT':'REJECT',reason,key);
  case 'stock.restock':case 'stock.dispose':return cases.disposeReturnedStock(actorId,id,version,intent==='stock.restock'?'RESTOCK':'DISPOSE',reason,key);
  case 'refund.authorize':return cases.requestRefund(actorId,id,version,reason,key);
  case 'refund.enqueue':return refunds.enqueue(actorId,id,key);
  case 'refund.retry':return refunds.retryFailed(actorId,id,text('previousJobId'),reason,key);
  case 'recovery.receipt':if(!options.provider)throw new Error('TEST_PROVIDER_NOT_CONFIGURED');return cases.recordRecoveryFunding(actorId,options.provider,text('proof'),text('signature'),key);
  case 'refund.run':await new FinanceAuthority(client,options).check(actorId);if(!options.provider)throw new Error('TEST_PROVIDER_NOT_CONFIGURED');return refunds.runOnce(options.provider,id);
  case 'payout.candidate':return payouts.createCandidate(actorId,id,text('amountMinor'),key);
  case 'payout.approve':return payouts.approve(actorId,id,version,reason,key);
  case 'payout.run':await client.$transaction(tx=>authorize(tx,actorId,options.eliUserId,'ELI'));if(!options.provider)throw new Error('TEST_PROVIDER_NOT_CONFIGURED');return payouts.runOnce(options.provider,id);
  case 'available.release':return eligibility.releaseAvailable(actorId,id,version,text('amountMinor'),key);
  case 'reserve.release':return eligibility.releaseReserve(actorId,id,version,text('amountMinor'),reason,key);
  case 'risk.reconcile':return eligibility.reconcileRisk(actorId,id,reason,key);
  case 'risk.consume':if(!options.provider)throw new Error('TEST_PROVIDER_NOT_CONFIGURED');return eligibility.recordRiskConsumption(actorId,options.provider,text('proof'),text('signature'),key);
  case 'destination':return eligibility.setDestination(actorId,id,version,{scope:'TEST_ONLY',currency:text('currency'),providerRef:text('providerRef'),maskedLabel:text('maskedLabel')},key);
  case 'finance.grant':return new FinanceAuthority(client,options).set(actorId,id,version,z.enum(['true','false']).parse(data.get('enabled'))==='true',reason,key);
 }
}
