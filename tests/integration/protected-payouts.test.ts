import {afterAll,expect,test} from 'vitest';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {db} from '../../src/lib/db';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress} from './protected-fixture';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {SettlementEligibility} from '../../src/modules/settlements/infrastructure/eligibility';
import {allocationBalances} from '../../src/modules/settlements/infrastructure/repository';
import {ProtectedCases} from '../../src/modules/commerce/infrastructure/returns';
import {SellerPayouts,type PayoutRequest} from '../../src/modules/settlements/infrastructure/payouts';
import {FinanceAuthority} from '../../src/modules/settlements/infrastructure/finance-authority';

afterAll(()=>db.$disconnect());
async function fixture(){
 const s=await protectedSupplier(),b=await protectedBuyerPolicy();let now=new Date('2026-10-26T10:00:00Z');const clock=()=>now;
 const orders=new ProtectedOrders(db,clock),lines=[{productId:s.product.id,quantity:1}],quote=await orders.review(b.userId,lines,b.policyId),order=await orders.confirmProtectedOrder(b.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},b.policyId);
 const buyerProvider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),paid=buyerProvider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy(),clock).settle(buyerProvider,paid.body,paid.signature);
 const [a]=await db.$queryRaw<{id:string;version:number}[]>`SELECT id,version FROM "SellerAllocation" WHERE "orderId"=${order.id}`;
 const [line]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${a.id}`;
 const shipping=new ProtectedShipments(db,{clock});await shipping.acceptAllocation(s.owner.userId,a.id,a.version,key());
 const pack=await shipping.submitTracking(s.owner.userId,a.id,2,{carrier:'TEST_ONLY',tracking:'TRACK-'+key(),lines:[{id:line.id,quantity:1}]},key());
 await shipping.reviewCarrierEvidence(s.admin.userId,pack.id,1,{kind:'CARRIER_ACCEPTED',proof:'TEST_ONLY dispatch'},key());await shipping.reviewCarrierEvidence(s.admin.userId,pack.id,2,{kind:'DELIVERED',proof:'TEST_ONLY delivered'},key());
 now=new Date(+now+3600001);
 const eligibility=new SettlementEligibility(db,{eliUserId:s.eli.userId,clock});await eligibility.setDestination(s.eli.userId,s.profile.id,0,{scope:'TEST_ONLY',currency:'IRR',providerRef:'TEST_ONLY-destination',maskedLabel:'مقصد آزمایشی'},key());
 const [version]=await db.$queryRaw<{version:number}[]>`SELECT version FROM "SellerAllocation" WHERE id=${a.id}`;await eligibility.releaseAvailable(s.eli.userId,a.id,version.version,'40',key());
 return {s,b,a,line,order,clock,eligibility,advance(){now=new Date(+now+2000);}};
}
function provider(timeout=false){
 const calls:string[]=[],proofs=new Map<string,{raw:string;signature:string}>(),sign=(v:unknown)=>{const raw=JSON.stringify(v);return {raw,signature:createHmac('sha256','TEST_ONLY-payout-secret').update(raw).digest('hex')};};
 const port={scope:'TEST_ONLY' as const,name:'local-seller-payout',async request(c:PayoutRequest){calls.push(c.jobId);if(!proofs.has(c.jobId))proofs.set(c.jobId,sign({jobId:c.jobId,eventId:key(),amountMinor:c.amountMinor,currency:c.currency,destinationHash:createHash('sha256').update(c.destinationReference).digest('hex'),outcome:'SUCCEEDED'}));if(timeout)throw new Error('network lost after bank acceptance');return proofs.get(c.jobId)!;},async lookup(c:PayoutRequest){return proofs.get(c.jobId)??null;},verify(raw:string,signature:string){const expected=createHmac('sha256','TEST_ONLY-payout-secret').update(raw).digest('hex');if(!/^[a-f0-9]{64}$/.test(signature)||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))throw new Error('FORBIDDEN');return JSON.parse(raw);}};
 return {port,calls,proofs,sign};
}

test('only Eli approves; reserved is not paid; competing workers and proof replay pay exactly once',async()=>{
 const f=await fixture(),remote=provider(),payouts=new SellerPayouts(db,{eliUserId:f.s.eli.userId,providerName:remote.port.name,clock:f.clock});
 const candidate=await payouts.createCandidate(f.s.owner.userId,f.a.id,'40',key());
 await new FinanceAuthority(db,{eliUserId:f.s.eli.userId}).set(f.s.eli.userId,f.s.admin.userId,0,true,'مجوز مالی حتی اختیار تسویه الی نیست',key());
 await db.roleAssignment.create({data:{userId:f.s.admin.userId,role:'Super Admin'}});
 await expect(payouts.read(f.s.other.userId,candidate.id)).rejects.toThrow('NOT_FOUND');
 await expect(payouts.approve(f.s.admin.userId,candidate.id,1,'تأیید نامجاز',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 const approved=await payouts.approve(f.s.eli.userId,candidate.id,1,'تأیید تسویه صرفاً آزمایشی',key());
 expect(await allocationBalances(db,f.s.owner.userId,f.a.id)).toMatchObject({availableMinor:'0',inflightMinor:'40',paidMinor:'0'});
 expect(remote.calls).toEqual([]);expect(approved.state).toBe('ELI_APPROVED');
 await Promise.all([payouts.runOnce(remote.port,candidate.id),payouts.runOnce(remote.port,candidate.id)]);
 expect(await allocationBalances(db,f.s.owner.userId,f.a.id)).toMatchObject({inflightMinor:'0',paidMinor:'40'});expect(remote.calls).toEqual([candidate.id]);
 const proof=remote.proofs.get(candidate.id)!;await payouts.receive(remote.port,proof.raw,proof.signature);
 await expect(payouts.receive(remote.port,proof.raw,'0'.repeat(64))).rejects.toThrow('FORBIDDEN');
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "LedgerTransaction" WHERE "orderId"=${f.order.id} AND kind='PAYOUT_SUCCEEDED'`).toEqual([{count:1}]);
 const altered=remote.sign({...JSON.parse(proof.raw),eventId:key(),destinationHash:'0'.repeat(64)});
 await expect(payouts.receive(remote.port,altered.raw,altered.signature)).rejects.toThrow('TRANSFER_PROOF_MISMATCH');
 const oldProcessing=remote.sign({...JSON.parse(proof.raw),eventId:key(),outcome:'PROCESSING'});
 expect(await payouts.receive(remote.port,oldProcessing.raw,oldProcessing.signature)).toEqual({status:'SUCCEEDED'});
 const conflict=remote.sign({...JSON.parse(proof.raw),eventId:key(),outcome:'FAILED'});
 await expect(payouts.receive(remote.port,conflict.raw,conflict.signature)).rejects.toThrow('CONFLICTING_PROVIDER_RESULT');
});

test('changed destination or newly opened claim invalidates an unexecuted approval without paying',async()=>{
 const f=await fixture(),remote=provider(),p=new SellerPayouts(db,{eliUserId:f.s.eli.userId,providerName:remote.port.name,clock:f.clock}),c=await p.createCandidate(f.s.owner.userId,f.a.id,'40',key());await p.approve(f.s.eli.userId,c.id,1,'تأیید اولیه',key());
 await f.eligibility.setDestination(f.s.eli.userId,f.s.profile.id,1,{scope:'TEST_ONLY',currency:'IRR',providerRef:'TEST_ONLY-new-destination',maskedLabel:'مقصد تازه'},key());
 expect(await p.runOnce(remote.port,c.id)).toMatchObject({status:'BLOCKED'});expect(remote.calls).toEqual([]);
 expect(await allocationBalances(db,f.s.owner.userId,f.a.id)).toMatchObject({availableMinor:'40',inflightMinor:'0',paidMinor:'0'});
 const second=await p.createCandidate(f.s.owner.userId,f.a.id,'40',key());await p.approve(f.s.eli.userId,second.id,1,'تأیید مقصد جدید',key());
 const cases=new ProtectedCases(db,{eliUserId:f.s.eli.userId,clock:f.clock}),issue=await cases.openDispute(f.b.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'اختلاف پس از تأیید و پیش از ارسال وجه',key());
 expect(await p.runOnce(remote.port,second.id)).toMatchObject({status:'BLOCKED'});expect(remote.calls).toEqual([]);
 await new FinanceAuthority(db,{eliUserId:f.s.eli.userId}).set(f.s.eli.userId,f.s.admin.userId,0,true,'مجوز مالی آزمایشی',key());
 const decision=await cases.decide(f.s.admin.userId,issue.id,issue.version,'APPROVE','وجه ارسال نشده و به خریدار برگردد',key());
 expect(await cases.requestRefund(f.s.admin.userId,issue.id,decision.version,'آزادسازی انتقال اجرا نشده',key())).toMatchObject({state:'REFUND_AUTHORIZED'});
});

test('ambiguous payout reconciles after process restart without a replacement bank request',async()=>{
 const f=await fixture(),remote=provider(true),options={eliUserId:f.s.eli.userId,providerName:remote.port.name,clock:f.clock},p=new SellerPayouts(db,options),c=await p.createCandidate(f.s.owner.userId,f.a.id,'40',key());await p.approve(f.s.eli.userId,c.id,1,'تأیید آزمایشی',key());
 expect(await p.runOnce(remote.port,c.id)).toMatchObject({status:'RECONCILIATION_REQUIRED'});
 expect(await allocationBalances(db,f.s.owner.userId,f.a.id)).toMatchObject({inflightMinor:'40',paidMinor:'0'});
 f.advance();expect(await new SellerPayouts(db,options).runOnce(remote.port,c.id)).toMatchObject({status:'SUCCEEDED'});expect(remote.calls).toEqual([c.id]);
});
test('recovery funding cannot decide an ambiguous payout; only reconciled past payment becomes seller debt',async()=>{
 const f=await fixture(),remote=provider(true),options={eliUserId:f.s.eli.userId,providerName:remote.port.name,clock:f.clock},p=new SellerPayouts(db,options),c=await p.createCandidate(f.s.owner.userId,f.a.id,'40',key());await p.approve(f.s.eli.userId,c.id,1,'تأیید آزمایشی',key());await p.runOnce(remote.port,c.id);
 const finance=new FinanceAuthority(db,options);await finance.set(f.s.eli.userId,f.s.admin.userId,0,true,'مجوز مالی رسیدگی',key());
 const cases=new ProtectedCases(db,options),issue=await cases.openDispute(f.b.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'اختلاف هم‌زمان با انتقال مبهم',key()),accepted=await cases.decide(f.s.admin.userId,issue.id,1,'APPROVE','حق خریدار محفوظ بماند',key());
 expect(await cases.requestRefund(f.s.admin.userId,issue.id,accepted.version,'نباید از وجه درحال انتقال برداشت شود',key())).toMatchObject({state:'NEEDS_FUNDING'});
 const proof=remote.sign({eventId:key(),caseId:issue.id,allocationId:f.a.id,amountMinor:'40',currency:'IRR',source:'TEST_ONLY funded simulator',occurredAt:f.clock().toISOString(),outcome:'success'});
 await expect(cases.recordRecoveryFunding(f.s.admin.userId,remote.port,proof.raw,proof.signature,key())).rejects.toThrow('PAYOUT_RECONCILIATION_REQUIRED');
 f.advance();expect(await p.runOnce(remote.port,c.id)).toEqual({status:'SUCCEEDED'});
 await cases.recordRecoveryFunding(f.s.admin.userId,remote.port,proof.raw,proof.signature,key());const current=await cases.read(f.b.userId,issue.id);
 expect(await cases.requestRefund(f.s.admin.userId,issue.id,current.version,'وجه جبران مستقل و پرداخت قبلی قطعی',key())).toMatchObject({state:'REFUND_AUTHORIZED'});
 expect(await allocationBalances(db,f.s.owner.userId,f.a.id)).toMatchObject({paidMinor:'40',recoveryReceivableMinor:'40',inflightMinor:'0',disputedMinor:'0',refundHeldMinor:'116'});
});
