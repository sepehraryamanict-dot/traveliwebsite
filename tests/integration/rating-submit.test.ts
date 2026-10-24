import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ratingSchemaFixture} from './rating-schema-fixture';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {requestData,processDataRequest} from '../../src/modules/privacy/service';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {PhysicalOperationsRepository} from '../../src/modules/commerce/infrastructure/operations';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';

afterAll(()=>db.$disconnect());
async function fixture(){
 const f=await ratingSchemaFixture(db),order=await f.order();
 await db.physicalOrderItem.update({where:{orderId_productId:{orderId:order.id,productId:f.product.id}},data:{state:'FULFILLED'}});
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 const service=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let item=await service.get({id:admin.id,roles:['Admin']},f.product.id);
 for(const state of ['Internal Review','Approved','Published'] as const)item=await service.move({id:admin.id,roles:['Admin']},item.id,item.version,state);
 return {...f,nextOrder:f.order,order,admin,repository:new ProductRatingRepository(db)};
}

test('delivered purchase creates an immediate public review, another purchase stays independent',async()=>{
 const f=await fixture();
 const first=await f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:2,body:'تجربه خرید اول',expectedVersion:0});
 const persisted=await db.productRating.findUniqueOrThrow({where:{id:first.id}});
 expect(persisted.createdAt.getTime()).toBeLessThan(Date.now()+1000);
 expect(persisted.createdAt.getTime()).toBeGreaterThan(Date.now()-60000);
 const next=await f.nextOrder();await db.physicalOrderItem.update({where:{orderId_productId:{orderId:next.id,productId:f.product.id}},data:{state:'FULFILLED'}});
 const second=await f.repository.createForPurchase(f.user.id,next.id,f.product.id,{score:5,body:'تجربه خرید دوم',expectedVersion:0});
 expect(first).toMatchObject({score:2,version:1,visibility:'PUBLISHED'});expect(second.id).not.toBe(first.id);
 expect((await f.repository.publicView(f.product.id)).summary).toEqual({count:2,sum:'7',average:3.5});
 expect(await f.repository.summaries([f.product.id])).toEqual({status:'ready',byProductId:{[f.product.id]:{count:2,sum:'7',average:3.5}}});
 expect(await db.auditEvent.count({where:{actorId:f.user.id,action:'rating.created'}})).toBe(2);
 expect(JSON.stringify(first)).not.toContain(f.order.id);expect(JSON.stringify(first)).not.toContain(f.user.id);
});

test('a second simultaneous submit for the same order line conflicts instead of allocating another purchase',async()=>{
 const f=await fixture();
 const results=await Promise.allSettled([f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:2,expectedVersion:0}),f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:5,expectedVersion:0})]);
 expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 expect(results.find(x=>x.status==='rejected')).toMatchObject({reason:{message:'CONFLICT'}});
 expect(await db.productRating.count({where:{qualifyingOrderId:f.order.id,productId:f.product.id}})).toBe(1);
});

test('another buyer, a non-purchasing administrator and a wrong order line cannot submit',async()=>{
 const f=await fixture(),other=await ratingSchemaFixture(db);
 for(const actor of [other.user.id,f.admin.id])await expect(f.repository.createForPurchase(actor,f.order.id,f.product.id,{score:5,expectedVersion:0})).rejects.toThrow('NOT_FOUND');
 await expect(f.repository.createForPurchase(f.user.id,f.order.id,other.product.id,{score:5,expectedVersion:0})).rejects.toThrow('NOT_FOUND');
 await expect(f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:5,expectedVersion:0,userId:other.user.id})).rejects.toThrow();
 expect(await db.productRating.count({where:{productId:f.product.id}})).toBe(0);
});

test('payment, shipment or a missing delivery proof alone never qualifies a purchase',async()=>{
 for(const fulfillment of ['PAID','SHIPPED','DELIVERED']){
  const f=await fixture();
  await db.physicalOrderOperation.update({where:{orderId:f.order.id},data:{fulfillment,...(fulfillment==='DELIVERED'?{deliveryEvidence:'     '}:{})}});
  await expect(f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:5,expectedVersion:0})).rejects.toThrow('NOT_DELIVERED');
 }
});

test('an archived or unsupported product cannot receive a new vote',async()=>{
 const f=await fixture();await db.product.update({where:{id:f.product.id},data:{publishedRevisionId:null,publishedAt:null,publishedSlug:null,state:'Archived'}});
 await expect(f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:5,expectedVersion:0})).rejects.toThrow('UNAVAILABLE');
 const g=await ratingSchemaFixture(db,'JEWELI'),order=await g.order();
 await expect(f.repository.createForPurchase(g.user.id,order.id,g.product.id,{score:5,expectedVersion:0})).rejects.toThrow('UNAVAILABLE');
});

test('owner order projection contains only its purchased lines and edit clears text explicitly',async()=>{
 const f=await fixture(),other=await ratingSchemaFixture(db);
 expect((await f.repository.purchase(f.user.id,f.order.id)).entries).toEqual([expect.objectContaining({productId:f.product.id,canCreate:true,review:null})]);
 await expect(f.repository.purchase(other.user.id,f.order.id)).rejects.toThrow('NOT_FOUND');
 const created=await f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:3,body:'متن قابل پاک سازی',expectedVersion:0});
 expect(await f.repository.edit(f.user.id,created.id,{score:4,body:null,expectedVersion:1})).toMatchObject({body:null,score:4,version:2});
 expect((await f.repository.purchase(f.user.id,f.order.id)).entries[0].review).toMatchObject({id:created.id,score:4});
});

test('submit racing account deletion never leaves text or a public contribution',async()=>{
 const f=await fixture(),deletion=await requestData(f.user.id,'DELETE');
 const results=await Promise.allSettled([f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:1,body:'تجربه واقعی',expectedVersion:0}),processDataRequest(deletion.id)]);
 expect(results[1].status).toBe('fulfilled');
 expect((await f.repository.publicView(f.product.id)).summary.count).toBe(0);
 expect(await db.productRating.count({where:{userId:f.user.id,body:{not:null}}})).toBe(0);
});

test('private review pages and moderator queue enforce fresh owner and role permissions',async()=>{
 const f=await fixture(),other=await ratingSchemaFixture(db);
 const created=await f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:3,expectedVersion:0});
 expect((await f.repository.listOwn(f.user.id)).items.map(row=>row.id)).toEqual([created.id]);
 expect((await f.repository.listOwn(other.user.id)).items).toEqual([]);
 await expect(f.repository.own(other.user.id,created.id)).rejects.toThrow('NOT_FOUND');
 expect(await f.repository.own(f.user.id,created.id)).toMatchObject({id:created.id,productId:f.product.id});
 await expect(f.repository.adminQueue(other.user.id)).rejects.toThrow('FORBIDDEN');
 expect((await f.repository.adminQueue(f.admin.id)).items.some(row=>row.id===created.id)).toBe(true);
});

test('a refund after proven delivery never prevents a new independent review',async()=>{
 const f=await fixture();
 // Policy fixture, not a claim that post-delivery refund execution exists in commerce.
 await db.physicalRefund.create({data:{orderId:f.order.id,status:'SUCCEEDED',amountMinor:100n,currency:'IRR',policyVersion:'test-only',provider:'local',providerReference:crypto.randomUUID(),providerEventId:crypto.randomUUID(),payloadHash:'test-only'}});
 expect(await f.repository.createForPurchase(f.user.id,f.order.id,f.product.id,{score:1,body:'تجربه پس از بازپرداخت',expectedVersion:0})).toMatchObject({score:1,visibility:'PUBLISHED'});
});

test('actual cart, verified local payment and authorized shipment/delivery lead to a review and privacy-safe removal',async()=>{
 const f=await fixture(),actor={id:f.admin.id,roles:['Admin']},products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let product=await products.get(actor,f.product.id);
 product=await products.edit(actor,product.id,product.version,{categoryId:product.categoryId,slug:product.slug,title:product.title,body:product.body,currency:'IRR',priceMinor:'100',specifications:[]});
 for(const next of ['Internal Review','Approved','Published'] as const)product=await products.move(actor,product.id,product.version,next);
 const cart=new PrismaCommerceRepository(db),checkout=new PhysicalCheckoutRepository(db,localCommercePolicy({taxBasisPoints:'0',shippingMinor:'0'}));
 await cart.add(f.user.id,product.id,1);const quote=await checkout.review(f.user.id);
 const order=await checkout.confirm(f.user.id,{cartVersion:quote.cartVersion,quoteDigest:quote.digest,idempotencyKey:crypto.randomUUID(),shipping:{recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'}});
 const provider=new LocalPaymentProvider('review-local-payment-test-secret-32-characters'),payment=provider.simulate({orderId:order.id,currency:order.currency,amountMinor:order.amountMinor,outcome:'success'});
 await checkout.settle(provider,payment.body,payment.signature);
 await expect(f.repository.createForPurchase(f.user.id,order.id,product.id,{score:5,expectedVersion:0})).rejects.toThrow('NOT_DELIVERED');
 const operations=new PhysicalOperationsRepository(db);
 for(const next of ['PROCESSING','PACKED','SHIPPED','DELIVERED'] as const){const current=await operations.read(f.admin.id,order.id,true);await operations.move(f.admin.id,order.id,{expectedVersion:current.version,next,reason:'عملیات مجاز آزمون',...(next==='SHIPPED'?{carrier:'ارسال آزمون',tracking:'TRACK-REVIEW'}:{}),...(next==='DELIVERED'?{evidence:'تحویل توسط مسئول مجاز آزمون تأیید شد'}:{})});}
 const review=await f.repository.createForPurchase(f.user.id,order.id,product.id,{score:4,body:'نظر پس از مسیر واقعی سفارش',expectedVersion:0});
 expect((await f.repository.publicView(product.id)).summary).toEqual({count:1,sum:'4',average:4});
 await f.repository.edit(f.user.id,review.id,{score:3,expectedVersion:1,body:'ویرایش همین خرید'});
 expect((await f.repository.publicView(product.id)).summary.average).toBe(3);
 const deletion=await requestData(f.user.id,'DELETE');await processDataRequest(deletion.id);
 expect((await f.repository.publicView(product.id)).summary.count).toBe(0);
 expect(await db.productRatingRevision.count({where:{ratingId:review.id,body:{not:null}}})).toBe(0);
});
