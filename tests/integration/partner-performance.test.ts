import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress} from './protected-fixture';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
import {PartnerPerformanceSources} from '../../src/modules/partners/performance/repository';
import {ProtectedCases} from '../../src/modules/commerce/infrastructure/returns';
import {FinanceAuthority} from '../../src/modules/settlements/infrastructure/finance-authority';
import {RefundTransfers} from '../../src/modules/settlements/infrastructure/refund-transfers';
import {LocalProtectedProvider} from '../../src/modules/settlements/infrastructure/local-provider';
import {servicePublicFixture} from './service-public-fixture';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerPublication} from '../../src/modules/partners/infrastructure/publication';
import {ServiceReviewRepository} from '../../src/modules/ratings/infrastructure/service-repository';
afterAll(()=>db.$disconnect());
async function fixture(){
 const s=await protectedSupplier(),b=await protectedBuyerPolicy(),orders=new ProtectedOrders(db),lines=[{productId:s.product.id,quantity:2}],quote=await orders.review(b.userId,lines,b.policyId),order=await orders.confirmProtectedOrder(b.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},b.policyId);
 const bank=new LocalPaymentProvider('TEST_ONLY-performance-test-secret-32-characters'),proof=bank.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(bank,proof.body,proof.signature);
 const line=await db.sellerAllocationLine.findUniqueOrThrow({where:{orderId_productId:{orderId:order.id,productId:s.product.id}}}),shipments=new ProtectedShipments(db),sources=new PartnerPerformanceSources(db),ratings=new ProductRatingRepository(db);
 const watermark={time:0};
 const read=(scope:'REAL'|'TEST_ONLY'='TEST_ONLY')=>sources.readPartnerPerformanceFacts(s.profile.id,'TRAVEL_SHOP',new Date(Math.max(Date.now(),watermark.time)),{from:new Date('2026-01-01'),scope});
 return {s,b,order,line,shipments,sources,ratings,read,watermark};
}
async function deliver(f:Awaited<ReturnType<typeof fixture>>){
 await f.shipments.acceptAllocation(f.s.owner.userId,f.line.allocationId,1,key());const shipment=await f.shipments.submitTracking(f.s.owner.userId,f.line.allocationId,2,{carrier:'TEST_ONLY',tracking:'PERF-'+key(),lines:[{id:f.line.id,quantity:1}]},key());
 await f.shipments.reviewCarrierEvidence(f.s.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'شاهد پذیرش مرسوله صرفاً در آزمون'},key());
 const request=key();await f.shipments.confirmReceipt(f.b.userId,shipment.id,2,request);await f.shipments.confirmReceipt(f.b.userId,shipment.id,2,request);
 const review=await f.ratings.createForPurchase(f.b.userId,f.order.id,f.s.product.id,{expectedVersion:0,score:4,body:'تجربه واقعی در سناریوی آزمون'});f.watermark.time=+review.updatedAt;return review;
}
test('real PG sources count only delivered units once, never accepted/tracking-only claims, and isolate TEST_ONLY',async()=>{
 const f=await fixture();expect(await f.read()).toMatchObject({deliveredUnits:0,purchaseReviews:{count:0}});await deliver(f);
 expect(await f.read()).toMatchObject({deliveredUnits:1,onTimeDispatchUnits:1,dispatchSampleUnits:1,purchaseReviews:{count:1,sum:4,average:4}});
 expect(await f.read('REAL')).toMatchObject({deliveredUnits:0,purchaseReviews:{count:0}});
 expect(await f.sources.readPartnerPerformanceFacts(f.s.profile.id,'SOUVENIR_SHOP',new Date(),{scope:'TEST_ONLY'})).toMatchObject({deliveredUnits:0});
});
test('verified carrier acceptance enters dispatch samples before buyer delivery, without recording a delivered sale',async()=>{
 const f=await fixture();await f.shipments.acceptAllocation(f.s.owner.userId,f.line.allocationId,1,key());const shipment=await f.shipments.submitTracking(f.s.owner.userId,f.line.allocationId,2,{carrier:'TEST_ONLY',tracking:'DISPATCH-'+key(),lines:[{id:f.line.id,quantity:1}]},key());expect(await f.read()).toMatchObject({deliveredUnits:0,dispatchSampleUnits:0});
 await f.shipments.reviewCarrierEvidence(f.s.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'پذیرش حمل بدون ادعای تحویل'},key());expect(await f.read()).toMatchObject({deliveredUnits:0,dispatchSampleUnits:1,onTimeDispatchUnits:1});
});
test('current moderation and reviewer deletion revoke facts even with an earlier source cutoff',async()=>{
 const f=await fixture(),r=await deliver(f),cutoff=new Date(Math.max(Date.now(),+r.updatedAt));const read=()=>f.sources.readPartnerPerformanceFacts(f.s.profile.id,'TRAVEL_SHOP',cutoff,{scope:'TEST_ONLY'}),before=await read();expect(before.purchaseReviews.count).toBe(1);
 await f.ratings.hide(f.s.admin.userId,r.id,{expectedVersion:1,reason:'کنترل انتشار نظر در آزمون'});const hidden=await read();expect(hidden.purchaseReviews).toEqual({count:0,sum:0,average:null});expect(hidden.sourceDigest).not.toBe(before.sourceDigest);expect(hidden.deliveredUnits).toBe(1);
 const other=await fixture();await deliver(other);await db.user.update({where:{id:other.b.userId},data:{deletedAt:new Date()}});expect(await other.read()).toMatchObject({deliveredUnits:1,purchaseReviews:{count:0}});
});
test('a new current supplier cannot inherit the old immutable order attribution',async()=>{
 const f=await fixture();await deliver(f);const other=await protectedSupplier(),current=await db.product.findUniqueOrThrow({where:{id:f.s.product.id}}),listing=await db.partnerListing.findUniqueOrThrow({where:{productId:f.s.product.id}}),revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:current.id,version:current.version}}});
 const prepared=await other.publication.prepareListing(other.admin,other.profile.id,{kind:'PRODUCT',id:current.id,revisionId:revision.id},listing.version,key()),approved=await other.publication.approveListingByEli(other.eli,prepared.id,prepared.currentRevisionId,prepared.version,'انتساب جدید فقط برای آینده',key());await other.publication.publishApprovedListing(other.admin,approved.id,approved.version,key());
 expect(await f.read()).toMatchObject({deliveredUnits:1,purchaseReviews:{count:1}});expect(await f.sources.readPartnerPerformanceFacts(other.profile.id,'TRAVEL_SHOP',new Date(),{scope:'TEST_ONLY'})).toMatchObject({deliveredUnits:0,purchaseReviews:{count:0}});
});
test('bounded extraction refuses incomplete totals rather than ranking a partial batch',async()=>{
 const f=await fixture(),review=await deliver(f),cutoff=new Date(Math.max(Date.now(),+review.updatedAt));await expect(f.sources.readPartnerPerformanceFacts(f.s.profile.id,'TRAVEL_SHOP',cutoff,{scope:'TEST_ONLY',sourceLimit:1})).rejects.toThrow('SOURCE_LIMIT_EXCEEDED');
});
test('delivered then actually refunded purchases retain review and delivery evidence without assigning seller fault',async()=>{
 const f=await fixture();await deliver(f);const options={eliUserId:f.s.eli.userId},cases=new ProtectedCases(db,options);await new FinanceAuthority(db,options).set(f.s.eli.userId,f.s.admin.userId,0,true,'مجوز مالی فقط برای آزمون عملکرد',key());
 const issue=await cases.openReturn(f.b.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'بررسی مرجوعی واحد تحویل‌شده',key()),approved=await cases.decide(f.s.admin.userId,issue.id,1,'APPROVE','اجازه برگشت برای بررسی کالا',key()),receipt=await cases.confirmReturnedReceipt(f.s.admin.userId,issue.id,approved.version,'دریافت کالای برگشتی در آزمون',key()),inspected=await cases.inspectReturn(f.s.admin.userId,issue.id,receipt.version,'ACCEPT','بازرسی برگشت پذیرفته شد',key());await cases.requestRefund(f.s.admin.userId,issue.id,inspected.version,'مجوز بازپرداخت پس از بازرسی',key());
 const intent=await db.protectedRefundIntent.findFirstOrThrow({where:{caseId:issue.id}}),bank=new LocalProtectedProvider(db,'TEST_ONLY-performance-refund-secret-32-characters'),transfers=new RefundTransfers(db,{...options,providerName:bank.name}),job=await transfers.enqueue(f.s.admin.userId,intent.id,key());expect(await transfers.runOnce(bank,job.id)).toMatchObject({status:'SUCCEEDED'});
 expect(await f.read()).toMatchObject({deliveredUnits:1,purchaseReviews:{count:1,average:4},resolvedCaseUnits:1,sellerFaultUnits:null});
});
test('a replayed pre-dispatch cancellation remains one canceled unit, never a delivered sale',async()=>{
 const f=await fixture(),options={eliUserId:f.s.eli.userId},cases=new ProtectedCases(db,options);await new FinanceAuthority(db,options).set(f.s.eli.userId,f.s.admin.userId,0,true,'مجوز رسیدگی پیش از ارسال در آزمون',key());
 const issue=await cases.openDispute(f.b.userId,f.order.id,[{lineId:f.line.id,quantity:1}],'لغو واحد ارسال‌نشده',key()),approved=await cases.decide(f.s.admin.userId,issue.id,1,'APPROVE','استرداد واحد ارسال‌نشده',key()),request=key();await cases.requestRefund(f.s.admin.userId,issue.id,approved.version,'مجوز لغو مقدار مستقل',request);await cases.requestRefund(f.s.admin.userId,issue.id,approved.version,'مجوز لغو مقدار مستقل',request);
 expect(await f.read()).toMatchObject({deliveredUnits:0,canceledUnits:1,purchaseReviews:{count:0},sellerFaultUnits:null});
});
test('a current stay report is explicitly unverified and never a booking or transferable partner quality',async()=>{
 const service=await servicePublicFixture(db),common=Object.fromEntries(Object.entries(partnerGoodsInput).filter(([name])=>name!=='goods')),f=await partnerFixture({...common,kind:'SERVICE',channels:['STAYS'],service:{title:'همکار اقامت آزمون',location:'کاشان',description:'فقط آزمون',licenseInformation:'بدون ادعای مجوز واقعی',inquiryContact:'inquiry@example.test',capacityInformation:'فقط استعلام'}});
 let a=await f.service.submitApplication(f.owner,f.application.id,f.application.version,key());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',key());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'آماده',key());a=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{orderBy:{version:'desc'},take:1}}}),publication=new PartnerPublication(db,{eliUserId:f.eli.userId});await publication.publishProfile(f.admin,profile.id,profile.revisions[0].id,profile.version,key());
 const stay=await db.accommodation.findUniqueOrThrow({where:{id:service.stay.id}}),revision=await db.accommodationRevision.findUniqueOrThrow({where:{accommodationId_version:{accommodationId:stay.id,version:stay.version}}}),prepared=await publication.prepareListing(f.admin,profile.id,{kind:'STAY',id:stay.id,revisionId:revision.id},0,key()),approved=await publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'پذیرش اقامت آزمون',key());await publication.publishApprovedListing(f.admin,approved.id,approved.version,key());
 const reviews=new ServiceReviewRepository(db),review=await reviews.create(service.user.id,{kind:'STAY',id:stay.id},{score:5,expectedVersion:0}),reader=new PartnerPerformanceSources(db),cutoff=new Date(Math.max(Date.now(),+review.updatedAt));expect(await reader.readPartnerPerformanceFacts(profile.id,'STAYS',cutoff)).toMatchObject({deliveredUnits:0,purchaseReviews:{count:0},currentServiceReports:{count:1,average:5,evidence:'UNVERIFIED_CURRENT_LISTING_REPORTS'}});
 await reviews.hide(service.admin.id,review.id,{expectedVersion:1,reason:'کنترل انتشار نظر خدمات'});expect((await reader.readPartnerPerformanceFacts(profile.id,'STAYS',new Date())).currentServiceReports.count).toBe(0);
});
