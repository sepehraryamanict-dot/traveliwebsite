import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture} from './partner-fixture';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress} from './protected-fixture';
import {FinanceAuthority} from '../../src/modules/settlements/infrastructure/finance-authority';
import {ProtectedCases} from '../../src/modules/commerce/infrastructure/returns';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {allocationBalances} from '../../src/modules/settlements/infrastructure/repository';

afterAll(()=>db.$disconnect());

test('only actual active Eli grants audited finance authority; generic roles never suffice',async()=>{
 const f=await partnerFixture(),finance=new FinanceAuthority(db,{eliUserId:f.eli.userId});
 await db.roleAssignment.create({data:{userId:f.admin.userId,role:'Super Admin'}});
 await expect(finance.check(f.admin.userId)).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 await expect(finance.check(f.eli.userId)).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 await expect(finance.set(f.admin.userId,f.other.userId,0,true,'ارتقای غیرمجاز',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 const grantKey=key(),grant=await finance.set(f.eli.userId,f.other.userId,0,true,'مجوز مالی محدود و صریح در آزمون',grantKey);
 expect(grant).toEqual({version:1,enabled:true});
 expect(await finance.set(f.eli.userId,f.other.userId,0,true,'مجوز مالی محدود و صریح در آزمون',grantKey)).toEqual(grant);
 expect(await finance.check(f.other.userId)).toBe(true);
 await expect(finance.set(f.eli.userId,f.other.userId,0,false,'نسخه قدیمی',key())).rejects.toThrow('CONFLICT');
 await finance.set(f.eli.userId,f.other.userId,1,false,'لغو مجوز',key());
 await expect(finance.check(f.other.userId)).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 await finance.set(f.eli.userId,f.other.userId,2,true,'برقراری دوباره با نسخه تازه',key());
 await db.user.update({where:{id:f.other.userId},data:{deletedAt:new Date()}});
 await expect(finance.check(f.other.userId)).rejects.toThrow('AUTH_REQUIRED');
 await expect(db.$executeRaw`UPDATE "FinanceAuthorityRevision" SET enabled=true WHERE "userId"=${f.other.userId}`).rejects.toThrow('immutable');
});

async function caseFixture(){
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),clock=()=>new Date('2026-10-26T10:00:00Z'),orders=new ProtectedOrders(db,clock),lines=[{productId:supplier.product.id,quantity:2}],quote=await orders.review(buyer.userId,lines,buyer.policyId),order=await orders.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
 const provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy(),clock).settle(provider,payment.body,payment.signature);
 const [line]=await db.$queryRaw<{id:string;allocationId:string}[]>`SELECT id,"allocationId" FROM "SellerAllocationLine" WHERE "orderId"=${order.id}`;
 const cases=new ProtectedCases(db,{eliUserId:supplier.eli.userId,clock}),finance=new FinanceAuthority(db,{eliUserId:supplier.eli.userId});
 return {supplier,buyer,order,line,cases,finance,clock};
}

test('buyer claims are item scoped, idempotent and held exactly, with explicit finance decisions',async()=>{
 const f=await caseFixture(),selection=[{lineId:f.line.id,quantity:1}];
 await expect(f.cases.openReturn(f.buyer.userId,f.order.id,selection,'درخواست پیش از تحویل',key())).rejects.toThrow('RETURN_DELIVERY_REQUIRED');
 await expect(f.cases.openDispute(f.supplier.other.userId,f.order.id,selection,'دسترسی نامجاز',key())).rejects.toThrow('NOT_FOUND');
 const requestKey=key(),issue=await f.cases.openDispute(f.buyer.userId,f.order.id,selection,'اختلاف قلم اول',requestKey);
 expect(issue).toMatchObject({state:'OPEN',version:1});
 expect(await f.cases.openDispute(f.buyer.userId,f.order.id,selection,'اختلاف قلم اول',requestKey)).toEqual(issue);
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'98',reserveMinor:'5',disputedMinor:'103'});
 expect(await f.cases.read(f.buyer.userId,issue.id)).toMatchObject({lines:[{amountMinor:'113',quantity:1}]});
 await expect(f.cases.read(f.supplier.other.userId,issue.id)).rejects.toThrow('NOT_FOUND');
 await expect(f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:2}],'بیش از مقدار آزاد',key())).rejects.toThrow('CLAIM_QUANTITY_EXCEEDED');
 await expect(f.cases.decide(f.supplier.admin.userId,issue.id,1,'REJECT','تصمیم بدون مجوز مالی',key())).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی صرفاً آزمون',key());
 expect(await f.cases.decide(f.supplier.admin.userId,issue.id,1,'REJECT','رد مستند درخواست',key())).toMatchObject({state:'REJECTED',version:2});
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'196',reserveMinor:'10',disputedMinor:'0'});
 expect(await f.cases.openDispute(f.buyer.userId,f.order.id,selection,'اعتراض تازه با سابقه محفوظ',key())).toMatchObject({state:'OPEN'});
});

test('authorized receipt of a physical return creates quarantine, never automatic resell stock',async()=>{
 const f=await caseFixture(),shipments=new ProtectedShipments(db,{clock:f.clock});
 await shipments.acceptAllocation(f.supplier.owner.userId,f.line.allocationId,1,key());
 const shipment=await shipments.submitTracking(f.supplier.owner.userId,f.line.allocationId,2,{carrier:'TEST_ONLY',tracking:'TRACK-'+key(),lines:[{id:f.line.id,quantity:2}]},key());
 await shipments.reviewCarrierEvidence(f.supplier.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'TEST_ONLY dispatch evidence'},key());
 await shipments.reviewCarrierEvidence(f.supplier.admin.userId,shipment.id,2,{kind:'DELIVERED',proof:'TEST_ONLY delivery evidence'},key());
 const issue=await f.cases.openReturn(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'کالای تحویل‌شده معیوب است',key());
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی صرفاً آزمون',key());
 const accepted=await f.cases.decide(f.supplier.admin.userId,issue.id,issue.version,'APPROVE','برگشت با شاهد پذیرفته شد',key());
 expect(accepted.state).toBe('RETURN_EXPECTED');
 const receiptKey=key(),receipt=await f.cases.confirmReturnedReceipt(f.supplier.admin.userId,issue.id,accepted.version,'دریافت فیزیکی مستند در آزمون',receiptKey);
 expect(receipt.state).toBe('RETURN_RECEIVED');
 expect(await f.cases.confirmReturnedReceipt(f.supplier.admin.userId,issue.id,accepted.version,'دریافت فیزیکی مستند در آزمون',receiptKey)).toEqual(receipt);
 expect(await db.stock.findUnique({where:{productId:f.supplier.product.id}})).toMatchObject({onHand:1,committed:0});
 const rows=await db.$queryRaw<{quantity:number;state:string}[]>`SELECT quantity,state FROM "ProtectedReturnStock" WHERE "caseId"=${issue.id}`;
 expect(rows).toEqual([{quantity:1,state:'QUARANTINED'}]);
 const refundKey=key(),authorized=await f.cases.requestRefund(f.supplier.admin.userId,issue.id,receipt.version,'بازپرداخت واحد برگشتی مصوب آزمون',refundKey);
 expect(authorized.state).toBe('REFUND_AUTHORIZED');
 expect(await f.cases.requestRefund(f.supplier.admin.userId,issue.id,receipt.version,'بازپرداخت واحد برگشتی مصوب آزمون',refundKey)).toEqual(authorized);
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'98',reserveMinor:'5',disputedMinor:'0',refundHeldMinor:'113',paidMinor:'0'});
 const intents=await db.$queryRaw<{amount:string;state:string}[]>`SELECT "amountMinor"::text AS amount,state FROM "ProtectedRefundIntent" WHERE "caseId"=${issue.id}`;
 expect(intents).toEqual([{amount:'113',state:'AUTHORIZED'}]);
});
