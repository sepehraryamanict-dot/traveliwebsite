import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture} from './partner-fixture';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress,testProtectionPolicy} from './protected-fixture';
import {FinanceAuthority} from '../../src/modules/settlements/infrastructure/finance-authority';
import {ProtectedCases} from '../../src/modules/commerce/infrastructure/returns';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {allocationBalances,postLedgerTransaction} from '../../src/modules/settlements/infrastructure/repository';
import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {RefundTransfers,type RefundTransferRequest,type SignedRefundProof} from '../../src/modules/settlements/infrastructure/refund-transfers';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {processDataRequest,requestData,downloadExport} from '../../src/modules/privacy/service';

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

async function refundFixture(){
 const f=await caseFixture();await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی آزمون',key());
 const issue=await f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'استرداد واحد آزمایشی',key());
 const approved=await f.cases.decide(f.supplier.admin.userId,issue.id,issue.version,'APPROVE','استرداد در آزمون پذیرفته شد',key());
 await f.cases.requestRefund(f.supplier.admin.userId,issue.id,approved.version,'استرداد واحد آزمایشی مصوب',key());
 const [intent]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "ProtectedRefundIntent" WHERE "caseId"=${issue.id}`;
 return {...f,issue,intent};
}
function refundProvider(timeout=false){
 const results=new Map<string,SignedRefundProof>(),calls:string[]=[];
 const sign=(value:unknown)=>{const raw=JSON.stringify(value);return {raw,signature:createHmac('sha256','TEST_ONLY-refund-provider-secret').update(raw).digest('hex')};};
 const provider={name:'local-protected-refund',scope:'TEST_ONLY' as const,async request(command:RefundTransferRequest){
  calls.push(command.jobId);
  if(!results.has(command.jobId))results.set(command.jobId,sign({jobId:command.jobId,intentId:command.intentId,eventId:key(),amountMinor:command.amountMinor,currency:command.currency,referenceHash:createHash('sha256').update(command.originalReference).digest('hex'),outcome:'SUCCEEDED'}));
  if(timeout)throw new Error('Timeout after provider accepted transfer');return results.get(command.jobId)!;
 },async lookup(command:RefundTransferRequest){return results.get(command.jobId)??null;},verify(raw:string,signature:string){const expected=createHmac('sha256','TEST_ONLY-refund-provider-secret').update(raw).digest('hex');if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))throw new Error('FORBIDDEN');return JSON.parse(raw);}};
 return {provider,calls,results,sign};
}

test('refund outbox requires Finance authority and signed proof; competing workers transfer only once',async()=>{
 const f=await refundFixture(),remote=refundProvider(),transfers=new RefundTransfers(db,{eliUserId:f.supplier.eli.userId,providerName:remote.provider.name,clock:f.clock});
 await expect(transfers.enqueue(f.supplier.owner.userId,f.intent.id,key())).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 const requestKey=key(),job=await transfers.enqueue(f.supplier.admin.userId,f.intent.id,requestKey);
 expect(await transfers.enqueue(f.supplier.admin.userId,f.intent.id,requestKey)).toEqual(job);expect(remote.calls).toEqual([]);
 await Promise.all([transfers.runOnce(remote.provider,job.id),transfers.runOnce(remote.provider,job.id)]);
 expect(remote.calls).toEqual([job.id]);
 expect(await db.$queryRaw`SELECT state FROM "ProtectedRefundIntent" WHERE id=${f.intent.id}`).toEqual([{state:'SUCCEEDED'}]);
 expect(await f.cases.read(f.buyer.userId,f.issue.id)).toMatchObject({state:'REFUNDED'});
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({refundHeldMinor:'0',paidMinor:'0'});
 const proof=remote.results.get(job.id)!;
 await expect(transfers.receive(remote.provider,proof.raw,'0'.repeat(64))).rejects.toThrow('FORBIDDEN');
 await transfers.receive(remote.provider,proof.raw,proof.signature);
 const [count]=await db.$queryRaw<{count:number}[]>`SELECT count(*)::int AS count FROM "LedgerTransaction" WHERE "orderId"=${f.order.id} AND kind='REFUND_SUCCEEDED'`;expect(count.count).toBe(1);
 const altered=remote.sign({...JSON.parse(proof.raw),amountMinor:'114'});
 await expect(transfers.receive(remote.provider,altered.raw,altered.signature)).rejects.toThrow('TRANSFER_PROOF_MISMATCH');
});

test('ambiguous refund result survives worker restart and reconciles without issuing a second request',async()=>{
 const f=await refundFixture(),remote=refundProvider(true);let now=f.clock();const options={eliUserId:f.supplier.eli.userId,providerName:remote.provider.name,clock:()=>now},first=new RefundTransfers(db,options),job=await first.enqueue(f.supplier.admin.userId,f.intent.id,key());
 expect(await first.runOnce(remote.provider,job.id)).toMatchObject({status:'RECONCILIATION_REQUIRED'});
 expect(await db.$queryRaw`SELECT state FROM "ProtectedRefundIntent" WHERE id=${f.intent.id}`).toEqual([{state:'RECONCILIATION_REQUIRED'}]);
 now=new Date(+now+2000);const restarted=new RefundTransfers(db,options);
 expect(await restarted.runOnce(remote.provider,job.id)).toMatchObject({status:'SUCCEEDED'});
 expect(remote.calls).toEqual([job.id]);
 expect(await db.$queryRaw`SELECT state FROM "ProtectedRefundIntent" WHERE id=${f.intent.id}`).toEqual([{state:'SUCCEEDED'}]);
});
test('only a verified terminal refund failure permits an explicitly authorized replacement job',async()=>{
 const f=await refundFixture(),remote=refundProvider(),transfers=new RefundTransfers(db,{eliUserId:f.supplier.eli.userId,providerName:remote.provider.name,clock:f.clock}),first=await transfers.enqueue(f.supplier.admin.userId,f.intent.id,key());
 await expect(transfers.retryFailed(f.supplier.admin.userId,f.intent.id,first.id,'تلاش دوباره قبل از شکست قطعی',key())).rejects.toThrow('VERIFIED_TERMINAL_FAILURE_REQUIRED');
 const failed={...remote.provider,async request(c:RefundTransferRequest){return remote.sign({jobId:c.jobId,intentId:c.intentId,eventId:key(),amountMinor:c.amountMinor,currency:c.currency,referenceHash:createHash('sha256').update(c.originalReference).digest('hex'),outcome:'FAILED'});}};
 expect(await transfers.runOnce(failed,first.id)).toEqual({status:'FAILED'});
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({refundHeldMinor:'113'});
 const requestKey=key(),next=await transfers.retryFailed(f.supplier.admin.userId,f.intent.id,first.id,'خطای قطعی رفع شده؛ درخواست جایگزین',requestKey);
 expect(next.id).not.toBe(first.id);expect(await transfers.retryFailed(f.supplier.admin.userId,f.intent.id,first.id,'خطای قطعی رفع شده؛ درخواست جایگزین',requestKey)).toEqual(next);
 expect(await transfers.runOnce(remote.provider,next.id)).toEqual({status:'SUCCEEDED'});
 expect(await db.$queryRaw`SELECT state FROM "ProtectedRefundJob" WHERE id=${first.id}`).toEqual([{state:'FAILED'}]);
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "LedgerTransaction" WHERE "orderId"=${f.order.id} AND kind='REFUND_SUCCEEDED'`).toEqual([{count:1}]);
});

test('revoked Finance cannot start a transfer but a previously accepted transfer still reconciles',async()=>{
 const f=await refundFixture(),remote=refundProvider(),transfers=new RefundTransfers(db,{eliUserId:f.supplier.eli.userId,providerName:remote.provider.name,clock:f.clock});
 const job=await transfers.enqueue(f.supplier.admin.userId,f.intent.id,key());
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,1,false,'لغو پیش از اجرا',key());
 expect(await transfers.runOnce(remote.provider,job.id)).toEqual({status:'BLOCKED'});expect(remote.calls).toEqual([]);
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,2,true,'مجوز جدید برای همان تعهد',key());
 expect(await transfers.enqueue(f.supplier.admin.userId,f.intent.id,key())).toEqual(job);
 expect(await transfers.runOnce(remote.provider,job.id)).toEqual({status:'SUCCEEDED'});
 const g=await refundFixture(),ambiguous=refundProvider(true);let now=g.clock();const later=new RefundTransfers(db,{eliUserId:g.supplier.eli.userId,providerName:ambiguous.provider.name,clock:()=>now}),second=await later.enqueue(g.supplier.admin.userId,g.intent.id,key());
 await later.runOnce(ambiguous.provider,second.id);
 await db.user.update({where:{id:g.supplier.admin.userId},data:{deletedAt:new Date()}});
 now=new Date(+now+2000);
 expect(await later.runOnce(ambiguous.provider,second.id)).toEqual({status:'SUCCEEDED'});
 expect(ambiguous.calls).toEqual([second.id]);
});

test('buyer can withdraw an open case and reopen its units; tracking is not return receipt',async()=>{
 const f=await caseFixture(),issue=await f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'درخواست قابل انصراف',key());
 await expect(f.cases.withdraw(f.supplier.owner.userId,issue.id,1,'انصراف غیرمجاز',key())).rejects.toThrow('NOT_FOUND');
 const requestKey=key(),result=await f.cases.withdraw(f.buyer.userId,issue.id,1,'انصراف خریدار از درخواست',requestKey);
 expect(result).toMatchObject({state:'WITHDRAWN',version:2});
 expect(await f.cases.withdraw(f.buyer.userId,issue.id,1,'انصراف خریدار از درخواست',requestKey)).toEqual(result);
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'196',reserveMinor:'10',disputedMinor:'0'});
 expect(await f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:2}],'درخواست مجدد تمام اقلام',key())).toMatchObject({state:'OPEN'});
});
test('competing full-quantity claims and refund authorizations cannot reserve the same units twice',async()=>{
 const f=await caseFixture(),selection=[{lineId:f.line.id,quantity:2}],claims=await Promise.allSettled([f.cases.openDispute(f.buyer.userId,f.order.id,selection,'اختلاف هم‌زمان اول',key()),f.cases.openDispute(f.buyer.userId,f.order.id,selection,'اختلاف هم‌زمان دوم',key())]);
 expect(claims.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(claims.filter(r=>r.status==='rejected')).toHaveLength(1);
 const winner=claims.find(r=>r.status==='fulfilled')!;if(winner.status!=='fulfilled')throw new Error('Missing fixture case');
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی آزمون هم‌زمان',key());
 const approved=await f.cases.decide(f.supplier.admin.userId,winner.value.id,1,'APPROVE','تأیید مستند مقدار کامل',key());
 const results=await Promise.allSettled([f.cases.requestRefund(f.supplier.admin.userId,approved.id,approved.version,'تأیید اول بازپرداخت',key()),f.cases.requestRefund(f.supplier.admin.userId,approved.id,approved.version,'تأیید دوم بازپرداخت',key())]);
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'0',reserveMinor:'0',disputedMinor:'0',refundHeldMinor:'226'});
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "ProtectedRefundIntent" WHERE "caseId"=${approved.id}`).toEqual([{count:1}]);
});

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
test('only the attributed supplier can append a response; it cannot decide the case or change money',async()=>{
 const f=await caseFixture(),issue=await f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'شرح خصوصی خریدار برای ادمین مالی',key()),requestKey=key();
 await expect(f.cases.respondSeller(f.supplier.other.userId,issue.id,f.line.allocationId,1,'پاسخ نامجاز',key())).rejects.toThrow('NOT_FOUND');
 await expect(f.cases.respondSeller(f.supplier.eli.userId,issue.id,f.line.allocationId,1,'الی مالک این عرضه نیست',key())).rejects.toThrow('NOT_FOUND');
 const response=await f.cases.respondSeller(f.supplier.owner.userId,issue.id,f.line.allocationId,1,'شاهد پاسخ فروشنده برای خریدار و تیم مالی',requestKey);
 expect(response).toMatchObject({state:'OPEN',version:2});expect(await f.cases.respondSeller(f.supplier.owner.userId,issue.id,f.line.allocationId,1,'شاهد پاسخ فروشنده برای خریدار و تیم مالی',requestKey)).toEqual(response);
 expect((await f.cases.read(f.buyer.userId,issue.id)).events).toEqual(expect.arrayContaining([expect.objectContaining({action:'SELLER_RESPONSE',evidence:'شاهد پاسخ فروشنده برای خریدار و تیم مالی'})]));
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'98',disputedMinor:'103',reserveMinor:'5'});
});
test('late payment remains refundable by Finance after buyer deletion, without impersonating that buyer',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),orders=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],quote=await orders.review(buyer.userId,lines,buyer.policyId),order=await orders.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},buyer.policyId),checkout=new PhysicalCheckoutRepository(db,localCommercePolicy());
 await checkout.cancel(buyer.userId,order.id);await db.user.update({where:{id:buyer.userId},data:{deletedAt:new Date()}});
 const bank=new LocalPaymentProvider('TEST_ONLY-late-provider-secret-at-least-32-characters'),paid=bank.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await checkout.settle(bank,paid.body,paid.signature);
 const options={eliUserId:supplier.eli.userId};await new FinanceAuthority(db,options).set(supplier.eli.userId,supplier.admin.userId,0,true,'مجوز مالی رسیدگی به پرداخت دیرهنگام',key());
 const cases=new ProtectedCases(db,options);await expect(cases.openLatePaymentCase(supplier.owner.userId,order.id,'تلاش بدون اختیار مالی',key())).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 const requestKey=key(),issue=await cases.openLatePaymentCase(supplier.admin.userId,order.id,'استرداد پرداخت دیرهنگام حساب حذف‌شده',requestKey);
 expect(await cases.openLatePaymentCase(supplier.admin.userId,order.id,'استرداد پرداخت دیرهنگام حساب حذف‌شده',requestKey)).toEqual(issue);
 const approved=await cases.decide(supplier.admin.userId,issue.id,issue.version,'APPROVE','پرداخت دیرهنگام مستند است',key());
 expect(await cases.requestRefund(supplier.admin.userId,issue.id,approved.version,'بازپرداخت به منبع پرداخت اصلی',key())).toMatchObject({state:'REFUND_AUTHORIZED'});
 expect(await db.$queryRaw`SELECT "userId" FROM "ProtectedCase" WHERE id=${issue.id}`).toEqual([{userId:buyer.userId}]);
 expect(await db.$queryRaw`SELECT "actorId",action FROM "ProtectedCaseEvent" WHERE "caseId"=${issue.id} AND action='LATE_PAYMENT_CASE'`).toEqual([{actorId:supplier.admin.userId,action:'LATE_PAYMENT_CASE'}]);
});

test('a post-payout claim remains open; only verified new recovery funds authorize a refund and preserve seller debt',async()=>{
 const f=await caseFixture();
 // Arrange a historical paid obligation; no provider or bank is called by this fixture.
 await db.$transaction(async tx=>postLedgerTransaction(tx,{orderId:f.order.id,sourceKey:'TEST_ONLY-historical-payout:'+key(),currency:'IRR',kind:'PAYOUT_SUCCEEDED',paymentEventId:null},[{allocationId:f.line.allocationId,currency:'IRR',account:'PARTNER_HELD',direction:'DEBIT',amountMinor:'196'},{allocationId:f.line.allocationId,currency:'IRR',account:'FUNDS',direction:'CREDIT',amountMinor:'196'}]));
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی آزمون',key());
 const issue=await f.cases.openDispute(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'اعتراض پس از تسویه',key()),approved=await f.cases.decide(f.supplier.admin.userId,issue.id,1,'APPROVE','حق خریدار پس از تسویه برقرار است',key()),missing=await f.cases.requestRefund(f.supplier.admin.userId,issue.id,approved.version,'درخواست فاقد وجه کافی',key());
 expect(missing.state).toBe('NEEDS_FUNDING');
 const remote=refundProvider(),proof=remote.sign({eventId:key(),caseId:issue.id,allocationId:f.line.allocationId,amountMinor:'98',currency:'IRR',source:testProtectionPolicy.recoverySource,occurredAt:f.clock().toISOString(),outcome:'success'});
 await expect(f.cases.recordRecoveryFunding(f.supplier.admin.userId,remote.provider,proof.raw,'0'.repeat(64),key())).rejects.toThrow('FORBIDDEN');
 const fundingKey=key(),receipt=await f.cases.recordRecoveryFunding(f.supplier.admin.userId,remote.provider,proof.raw,proof.signature,fundingKey);
 expect(await f.cases.recordRecoveryFunding(f.supplier.admin.userId,remote.provider,proof.raw,proof.signature,fundingKey)).toEqual(receipt);
 const funded=await f.cases.read(f.buyer.userId,issue.id);
 expect(await f.cases.requestRefund(f.supplier.admin.userId,issue.id,funded.version,'وجه جدید تأییدشده',key())).toMatchObject({state:'REFUND_AUTHORIZED'});
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({paidMinor:'196',recoveryReceivableMinor:'98',refundHeldMinor:'113'});
 const excess=remote.sign({...JSON.parse(proof.raw),eventId:key(),amountMinor:'1'});
 await expect(f.cases.recordRecoveryFunding(f.supplier.admin.userId,remote.provider,excess.raw,excess.signature,key())).rejects.toThrow();
});

test('authorized receipt of a physical return creates quarantine, never automatic resell stock',async()=>{
 const f=await caseFixture(),shipments=new ProtectedShipments(db,{clock:f.clock});
 await shipments.acceptAllocation(f.supplier.owner.userId,f.line.allocationId,1,key());
 const shipment=await shipments.submitTracking(f.supplier.owner.userId,f.line.allocationId,2,{carrier:'TEST_ONLY',tracking:'TRACK-'+key(),lines:[{id:f.line.id,quantity:2}]},key());
 await shipments.reviewCarrierEvidence(f.supplier.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'TEST_ONLY dispatch evidence'},key());
 await shipments.reviewCarrierEvidence(f.supplier.admin.userId,shipment.id,2,{kind:'DELIVERED',proof:'TEST_ONLY delivery evidence'},key());
 const issue=await f.cases.openReturn(f.buyer.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'کالای تحویل‌شده معیوب است',key());
 await expect(db.$executeRaw`INSERT INTO "ProtectedReturnStock" (id,"caseId","productId",quantity) VALUES (${key()},${issue.id},${f.supplier.product.id},2)`).rejects.toThrow('RETURN_STOCK_SOURCE_REQUIRED');
 const [paymentJournal]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "LedgerTransaction" WHERE "orderId"=${f.order.id} AND kind='PAYMENT_VERIFIED'`;
 await expect(db.$executeRaw`INSERT INTO "ProtectedCaseHold" (id,"caseId","allocationId","sourceAccount","amountMinor","journalId") VALUES (${key()},${issue.id},${f.line.allocationId},'PARTNER_HELD',1,${paymentJournal.id})`).rejects.toThrow('CASE_HOLD_PROOF_REQUIRED');
 await f.finance.set(f.supplier.eli.userId,f.supplier.admin.userId,0,true,'مجوز مالی صرفاً آزمون',key());
 const accepted=await f.cases.decide(f.supplier.admin.userId,issue.id,issue.version,'APPROVE','برگشت با شاهد پذیرفته شد',key());
 expect(accepted.state).toBe('RETURN_EXPECTED');
 const tracked=await f.cases.submitReturnTracking(f.buyer.userId,issue.id,accepted.version,{carrier:'TEST_ONLY',tracking:'RETURN-'+key()},key());
 expect(tracked.state).toBe('RETURN_IN_TRANSIT');
 await expect(f.cases.requestRefund(f.supplier.admin.userId,issue.id,tracked.version,'رهگیری به‌تنهایی کافی نیست',key())).rejects.toThrow('INVALID_TRANSITION');
 const receiptKey=key(),receipt=await f.cases.confirmReturnedReceipt(f.supplier.admin.userId,issue.id,tracked.version,'دریافت فیزیکی مستند در آزمون',receiptKey);
 expect(receipt.state).toBe('RETURN_RECEIVED');
 expect(await f.cases.confirmReturnedReceipt(f.supplier.admin.userId,issue.id,tracked.version,'دریافت فیزیکی مستند در آزمون',receiptKey)).toEqual(receipt);
 expect(await db.stock.findUnique({where:{productId:f.supplier.product.id}})).toMatchObject({onHand:1,committed:0});
 const rows=await db.$queryRaw<{quantity:number;state:string}[]>`SELECT quantity,state FROM "ProtectedReturnStock" WHERE "caseId"=${issue.id}`;
 expect(rows).toEqual([{quantity:1,state:'QUARANTINED'}]);
 await expect(f.cases.disposeReturnedStock(f.supplier.owner.userId,issue.id,receipt.version,'RESTOCK','بازگشت بدون مجوز',key())).rejects.toThrow('FINANCE_AUTHORITY_REQUIRED');
 const stockBeforeRestock=await db.stock.findUniqueOrThrow({where:{productId:f.supplier.product.id}});
 const dispositionKey=key(),disposed=await f.cases.disposeReturnedStock(f.supplier.admin.userId,issue.id,receipt.version,'RESTOCK','کنترل کیفیت و مجوز فروش مجدد',dispositionKey);
 expect(await f.cases.disposeReturnedStock(f.supplier.admin.userId,issue.id,receipt.version,'RESTOCK','کنترل کیفیت و مجوز فروش مجدد',dispositionKey)).toEqual(disposed);
 expect(await db.stock.findUnique({where:{productId:f.supplier.product.id}})).toMatchObject({onHand:2,committed:0});
 await expect(new PrismaCommerceRepository(db).adjustStock(f.supplier.admin.userId,f.supplier.product.id,stockBeforeRestock.version,1,'ویرایش کهنه نباید کالای برگشتی را حذف کند')).rejects.toThrow('CONFLICT');
 await expect(f.cases.disposeReturnedStock(f.supplier.admin.userId,issue.id,disposed.version,'RESTOCK','تلاش افزایش موجودی دوباره',key())).rejects.toThrow('INVALID_TRANSITION');
 const inspected=await f.cases.inspectReturn(f.supplier.admin.userId,issue.id,disposed.version,'ACCEPT','تأیید صریح بازرسی کالای برگشتی',key());
 const refundKey=key(),authorized=await f.cases.requestRefund(f.supplier.admin.userId,issue.id,inspected.version,'بازپرداخت واحد برگشتی مصوب آزمون',refundKey);
 expect(authorized.state).toBe('REFUND_AUTHORIZED');
 expect(await f.cases.requestRefund(f.supplier.admin.userId,issue.id,inspected.version,'بازپرداخت واحد برگشتی مصوب آزمون',refundKey)).toEqual(authorized);
 expect(await allocationBalances(db,f.supplier.owner.userId,f.line.allocationId)).toMatchObject({heldMinor:'98',reserveMinor:'5',disputedMinor:'0',refundHeldMinor:'113',paidMinor:'0'});
 const intents=await db.$queryRaw<{amount:string;state:string}[]>`SELECT "amountMinor"::text AS amount,state FROM "ProtectedRefundIntent" WHERE "caseId"=${issue.id}`;
 expect(intents).toEqual([{amount:'113',state:'AUTHORIZED'}]);
 const ratings=new ProductRatingRepository(db,{clock:f.clock});
 expect((await ratings.purchase(f.buyer.userId,f.order.id)).entries[0].canCreate).toBe(true);
 const remote=refundProvider(),refunds=new RefundTransfers(db,{eliUserId:f.supplier.eli.userId,providerName:remote.provider.name,clock:f.clock});
 const [intent]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "ProtectedRefundIntent" WHERE "caseId"=${issue.id}`;
 const transfer=await refunds.enqueue(f.supplier.admin.userId,intent.id,key());await refunds.runOnce(remote.provider,transfer.id);
 expect(await ratings.createForPurchase(f.buyer.userId,f.order.id,f.supplier.product.id,{expectedVersion:0,score:4,body:'تجربه مستقل خرید تحویل‌شده پس از بازپرداخت'})).toMatchObject({score:4});
 const exportRequest=await requestData(f.buyer.userId,'EXPORT');await processDataRequest(exportRequest.id);
 const exported=await downloadExport(exportRequest.id,f.buyer.userId) as {protectedCommerce?:{cases:{id:string;reason:string}[]}};
 expect(exported.protectedCommerce?.cases).toEqual(expect.arrayContaining([expect.objectContaining({id:issue.id,reason:'کالای تحویل‌شده معیوب است'})]));
 const deletion=await requestData(f.buyer.userId,'DELETE');await processDataRequest(deletion.id);
 await expect(f.cases.read(f.buyer.userId,issue.id)).rejects.toThrow('AUTH_REQUIRED');
 expect(await db.$queryRaw`SELECT state FROM "ProtectedCase" WHERE id=${issue.id}`).toEqual([{state:'REFUNDED'}]);
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "LedgerTransaction" WHERE "orderId"=${f.order.id} AND kind='REFUND_SUCCEEDED'`).toEqual([{count:1}]);
});
