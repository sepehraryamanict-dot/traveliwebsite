import {db} from '../../src/lib/db';
import {protectedSupplier,protectedBuyerPolicy,testAddress,key} from './protected-fixture';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
export const testRankingPolicy={scope:'TEST_ONLY',cohort:'TRAVEL_SHOP',windowMs:86400000,minimumDeliveredUnits:1,criteria:[{metric:'ON_TIME_DISPATCH',weightBps:5000,minimumSamples:1},{metric:'PURCHASE_REVIEW',weightBps:5000,minimumSamples:1}],ties:'PARTNER_ID_ASC',volume:'DISPLAY_ONLY',reviewWindow:'CURRENT_ELIGIBLE_REVISION'};
export async function rankedSupplier(score=4,identities:{ownerUserId?:string;eliUserId?:string}={}){
 const s=await protectedSupplier('100',identities),b=await protectedBuyerPolicy(),orders=new ProtectedOrders(db),lines=[{productId:s.product.id,quantity:1}],q=await orders.review(b.userId,lines,b.policyId),order=await orders.confirmProtectedOrder(b.userId,{lines,quoteDigest:q.digest,requestKey:key(),shipping:testAddress},b.policyId),bank=new LocalPaymentProvider('TEST_ONLY-ranking-original-payment-secret-32-characters'),proof=bank.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(bank,proof.body,proof.signature);
 const line=await db.sellerAllocationLine.findUniqueOrThrow({where:{orderId_productId:{orderId:order.id,productId:s.product.id}}}),shipments=new ProtectedShipments(db);await shipments.acceptAllocation(s.owner.userId,line.allocationId,1,key());const shipment=await shipments.submitTracking(s.owner.userId,line.allocationId,2,{carrier:'TEST_ONLY',tracking:'RANK-'+key(),lines:[{id:line.id,quantity:1}]},key());await shipments.reviewCarrierEvidence(s.admin.userId,shipment.id,1,{kind:'CARRIER_ACCEPTED',proof:'پذیرش واقعی در سناریوی آزمون'},key());await shipments.confirmReceipt(b.userId,shipment.id,2,key());const ratings=new ProductRatingRepository(db),review=await ratings.createForPurchase(b.userId,order.id,s.product.id,{score,expectedVersion:0});
 return {s,b,review,ratings,cutoff:()=>new Date(Math.max(Date.now(),+review.updatedAt))};
}
