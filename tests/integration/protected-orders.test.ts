import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress,testProtectionPolicy,testCarrier,signedTestCarrier,extraProtectedProduct} from './protected-fixture';
import {ProtectedShipments} from '../../src/modules/commerce/infrastructure/shipments';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {PhysicalOperationsRepository} from '../../src/modules/commerce/infrastructure/operations';
afterAll(()=>db.$disconnect());
test('committed shipment contents are sealed and an empty shipment cannot be committed',async()=>{
 const s=await protectedSupplier(),extra=await extraProtectedProduct(s),b=await protectedBuyerPolicy(),orders=new ProtectedOrders(db),lines=[{productId:s.product.id,quantity:1},{productId:extra.id,quantity:1}],quote=await orders.review(b.userId,lines,b.policyId),order=await orders.confirmProtectedOrder(b.userId,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},b.policyId);
 const provider=new LocalPaymentProvider('TEST_ONLY-seal-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(provider,payment.body,payment.signature);
 const [a]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${order.id}`,items=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${a.id} ORDER BY id`,shipping=new ProtectedShipments(db);
 await shipping.acceptAllocation(s.owner.userId,a.id,1,key());const pack=await shipping.submitTracking(s.owner.userId,a.id,2,{carrier:'TEST_ONLY',tracking:'SEALED-'+key(),lines:[{id:items[0].id,quantity:1}]},key());
 await expect(db.$executeRaw`INSERT INTO "FulfillmentLine" ("fulfillmentId","allocationId","lineId",quantity) VALUES (${pack.id},${a.id},${items[1].id},1)`).rejects.toThrow('FULFILLMENT_SEALED');
 await expect(db.$executeRaw`INSERT INTO "Fulfillment" (id,"allocationId",carrier,tracking,"createdById") VALUES (${key()},${a.id},'TEST_ONLY','EMPTY-TEST',${s.owner.userId})`).rejects.toThrow('EMPTY_FULFILLMENT');
});
test('protected tables coexist with an unallocated legacy receipt',async()=>{
 const [row]=await db.$queryRaw<{policy:string|null;allocation:string|null;shipment:string|null}[]>`SELECT to_regclass('"ProtectionPolicyRevision"')::text AS policy,to_regclass('"SellerAllocation"')::text AS allocation,to_regclass('"Fulfillment"')::text AS shipment`;
 expect(row.policy).not.toBeNull();expect(row.allocation).not.toBeNull();expect(row.shipment).not.toBeNull();
 // Files share the same disposable cluster. Assert the specific legacy receipt,
 // not global emptiness after another file has already created protected orders.
 const buyer=await protectedBuyerPolicy(),id=key();
 await db.physicalOrder.create({data:{id,number:'TRV-LEGACY-'+key(),userId:buyer.userId,idempotencyKey:key(),requestHash:'0'.repeat(64),snapshot:{},shipping:testAddress,subtotalMinor:100n,taxMinor:0n,shippingMinor:0n,amountMinor:100n,currency:'IRR',policyVersion:'development-commerce-v1',provider:'local',providerReference:'local:'+id,createdAt:new Date('2026-10-27T09:00:00Z'),expiresAt:new Date('2026-10-27T10:00:00Z')}});
 expect(await db.$queryRaw`SELECT id FROM "SellerAllocation" WHERE "orderId"=${id}`).toEqual([]);
});

test('a newly approved price requires a fresh quote and cannot mutate an existing receipt',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),command={lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},original=await repo.confirmProtectedOrder(buyer.userId,command,buyer.policyId);
 const current=await supplier.products.get(supplier.actor,supplier.product.id);let product=await supplier.products.edit(supplier.actor,current.id,current.version,{categoryId:current.categoryId,slug:current.slug,title:current.title,body:current.body,specifications:[],priceMinor:'200',currency:'IRR'});
 for(const next of ['Internal Review','Approved'] as const)product=await supplier.products.move(supplier.actor,product.id,product.version,next);
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:product.id,version:product.version}}}),prepared=await supplier.publication.prepareListing(supplier.admin,supplier.profile.id,{kind:'PRODUCT',id:product.id,revisionId:revision.id},supplier.listing.version,key()),approved=await supplier.publication.approveListingByEli(supplier.eli,prepared.id,prepared.currentRevisionId,prepared.version,'New price approved',key());await supplier.publication.publishApprovedListing(supplier.admin,approved.id,approved.version,key());
 await expect(repo.confirmProtectedOrder(buyer.userId,{...command,requestKey:key()},buyer.policyId)).rejects.toThrow('CONFLICT');
 expect(await repo.confirmProtectedOrder(buyer.userId,command,buyer.policyId)).toMatchObject({id:original.id,amountMinor:original.amountMinor});
 expect(await db.physicalOrder.findUnique({where:{id:original.id}})).toMatchObject({amountMinor:116n});
});

test('concurrent buyers cannot reserve the same final supplier stock and legacy paths cannot bypass protection',async()=>{
 const supplier=await protectedSupplier(),a=await protectedBuyerPolicy(),b=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:supplier.product.id,quantity:3}];
 const first=await repo.review(a.userId,lines,a.policyId),second=await repo.review(b.userId,lines,b.policyId);
 await expect(new PrismaCommerceRepository(db).add(a.userId,supplier.product.id,1)).rejects.toThrow('NOT_SELLABLE');
 const results=await Promise.allSettled([repo.confirmProtectedOrder(a.userId,{lines,quoteDigest:first.digest,requestKey:key(),shipping:testAddress},a.policyId),repo.confirmProtectedOrder(b.userId,{lines,quoteDigest:second.digest,requestKey:key(),shipping:testAddress},b.policyId)]);
 expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(results.filter(r=>r.status==='rejected')).toHaveLength(1);
 const winner=results.find(r=>r.status==='fulfilled') as PromiseFulfilledResult<{id:string;amountMinor:string}>;
 const receipt=await db.physicalOrder.findUniqueOrThrow({where:{id:winner.value.id}}),provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:receipt.id,amountMinor:receipt.amountMinor.toString(),currency:receipt.currency,outcome:'success'});
 await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(provider,payment.body,payment.signature);
 const legacy=new PhysicalOperationsRepository(db);
 await expect(legacy.move(supplier.admin.userId,receipt.id,{expectedVersion:0,next:'PROCESSING',reason:'Legacy bypass attempt'})).rejects.toThrow('PROTECTED_WORKFLOW_REQUIRED');
 await expect(legacy.requestRefund(receipt.userId,receipt.id,{reason:'Legacy full refund bypass'})).rejects.toThrow('PROTECTED_WORKFLOW_REQUIRED');
 expect(await db.stock.findUnique({where:{productId:supplier.product.id}})).toMatchObject({onHand:3,committed:3,reserved:0});expect(await db.physicalRefund.count({where:{orderId:receipt.id}})).toBe(0);
});

test('forged, replayed and out-of-order carrier proofs cannot duplicate stock or fabricate delivery',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy(),now=new Date('2026-10-26T10:00:00Z'),repo=new ProtectedOrders(db,()=>now),shipments=new ProtectedShipments(db,{clock:()=>now}),lines=[{productId:supplier.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
 const provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy(),()=>now).settle(provider,payment.body,payment.signature);
 const [allocation]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${order.id}`;await shipments.acceptAllocation(supplier.owner.userId,allocation.id,1,key());
 const [line]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${allocation.id}`,shipment=await shipments.submitTracking(supplier.owner.userId,allocation.id,2,{carrier:'TEST_ONLY carrier',tracking:'TRACK-TEST-1',lines:[{id:line.id,quantity:1}]},key());
 const input={fulfillmentId:shipment.id,eventId:key(),kind:'CARRIER_ACCEPTED',occurredAt:now.toISOString(),proof:'TEST_ONLY signed acceptance'},signed=signedTestCarrier(input);
 await expect(shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,signed.raw,'0'.repeat(64),1,key())).rejects.toThrow('FORBIDDEN');
 const early=signedTestCarrier({...input,eventId:key(),kind:'DELIVERED'});await expect(shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,early.raw,early.signature,1,key())).rejects.toThrow('INVALID_TRANSITION');
 await shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,signed.raw,signed.signature,1,key());await shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,signed.raw,signed.signature,1,key());
 expect(await db.stock.findUnique({where:{productId:supplier.product.id}})).toMatchObject({onHand:2,committed:0});
 const altered=signedTestCarrier({...input,proof:'Changed authenticated payload'});await expect(shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,altered.raw,altered.signature,2,key())).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 const future=signedTestCarrier({...input,eventId:key(),kind:'DELIVERED',occurredAt:'2026-10-27T10:00:00Z'});await expect(shipments.recordVerifiedCarrierEvent(supplier.admin.userId,testCarrier,future.raw,future.signature,2,key())).rejects.toThrow('INVALID_EVIDENCE_TIME');
 expect(await db.$queryRaw`SELECT state FROM "Fulfillment" WHERE id=${shipment.id}`).toEqual([{state:'CARRIER_ACCEPTED'}]);
 await shipments.confirmReceipt(buyer.userId,shipment.id,2,key());
 const [delivered]=await db.$queryRaw<{deliveredAt:Date}[]>`SELECT "deliveredAt" FROM "SellerAllocation" WHERE id=${allocation.id}`;expect(delivered.deliveredAt.toISOString()).toBe('2026-10-26T10:00:00.000Z');
});

test('database refuses a protected receipt without complete balanced supplier allocations',async()=>{
 const buyer=await protectedBuyerPolicy();
 await expect(db.$transaction(async tx=>{
  const id=key();await tx.physicalOrder.create({data:{id,number:'TRV-'+key(),userId:buyer.userId,idempotencyKey:key(),requestHash:'0'.repeat(64),snapshot:{},shipping:testAddress,subtotalMinor:100n,taxMinor:0n,shippingMinor:0n,amountMinor:100n,currency:'IRR',policyVersion:buyer.policyId,provider:'local',providerReference:'local:'+id,createdAt:new Date('2026-10-27T09:00:00Z'),expiresAt:new Date('2026-10-27T10:00:00Z')}});
  await tx.$executeRaw`INSERT INTO "ProtectedOrder" ("orderId","policyRevisionId","policySnapshot") VALUES (${id},${buyer.policyId},${JSON.stringify(testProtectionPolicy)}::jsonb)`;
 })).rejects.toThrow('UNBALANCED_PROTECTED_ORDER');
});

test('paid rejected or expired allocations release committed stock once but preserve financial receipt',async()=>{
 const a=await protectedSupplier(),buyer=await protectedBuyerPolicy();let now=new Date('2026-10-26T10:00:00Z');const repo=new ProtectedOrders(db,()=>now),shipping=new ProtectedShipments(db,{clock:()=>now}),lines=[{productId:a.product.id,quantity:1}];
 const review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId),provider=new LocalPaymentProvider('TEST_ONLY-at-least-32-characters-secret'),event=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});
 await new PhysicalCheckoutRepository(db,localCommercePolicy(),()=>now).settle(provider,event.body,event.signature);
 const [allocation]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${order.id}`,requestKey=key();
 now=new Date('2026-10-26T11:00:00Z');await expect(shipping.acceptAllocation(a.owner.userId,allocation.id,1,key())).rejects.toThrow('ACCEPTANCE_EXPIRED');
 await shipping.expireAllocation(a.admin.userId,allocation.id,1,requestKey);await shipping.expireAllocation(a.admin.userId,allocation.id,1,requestKey);
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({onHand:3,reserved:0,committed:0});
 expect(await db.physicalOrder.findUnique({where:{id:order.id}})).toMatchObject({status:'PAID',paymentStatus:'PAID'});
 const second=await repo.review(buyer.userId,lines,buyer.policyId),next=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:second.digest,requestKey:key(),shipping:testAddress},buyer.policyId),payment=provider.simulate({orderId:next.id,amountMinor:next.amountMinor,currency:'IRR',outcome:'success'});
 await new PhysicalCheckoutRepository(db,localCommercePolicy(),()=>now).settle(provider,payment.body,payment.signature);
 const [rejected]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocation" WHERE "orderId"=${next.id}`;await shipping.rejectAllocation(a.owner.userId,rejected.id,1,key());
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({onHand:3,reserved:0,committed:0});
});

test('tracking does not dispatch, operator evidence dispatches once, buyer receipt is isolated to that supplier',async()=>{
 const a=await protectedSupplier(),b=await protectedSupplier(),buyer=await protectedBuyerPolicy();let now=new Date('2026-10-26T10:00:00Z');
 const repo=new ProtectedOrders(db,()=>now),shipping=new ProtectedShipments(db,{clock:()=>now}),lines=[{productId:a.product.id,quantity:2},{productId:b.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId),order=await repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId);
 const allocations=await db.$queryRaw<{id:string;partnerId:string;version:number;acceptBy:Date|null}[]>`SELECT * FROM "SellerAllocation" WHERE "orderId"=${order.id}`,allocation=allocations.find(r=>r.partnerId===a.profile.id)!;
 await expect(shipping.acceptAllocation(a.owner.userId,allocation.id,1,key())).rejects.toThrow('PAYMENT_REQUIRED');
 const provider=new LocalPaymentProvider('TEST_ONLY-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'}),checkout=new PhysicalCheckoutRepository(db,localCommercePolicy(),()=>now);
 await checkout.settle(provider,payment.body,payment.signature);
 const [paid]=await db.$queryRaw<{acceptBy:Date}[]>`SELECT "acceptBy" FROM "SellerAllocation" WHERE id=${allocation.id}`;expect(paid.acceptBy.toISOString()).toBe('2026-10-26T11:00:00.000Z');
 const accepted=await shipping.acceptAllocation(a.owner.userId,allocation.id,1,key());expect(accepted.version).toBe(2);
 await expect(shipping.readSeller(b.owner.userId,allocation.id)).rejects.toThrow('NOT_FOUND');
 const view=await shipping.readSeller(a.owner.userId,allocation.id);expect(JSON.stringify(view)).not.toContain(b.product.id);expect(JSON.stringify(view)).not.toContain(b.profile.id);expect(JSON.stringify(view)).not.toContain(buyer.userId);
 expect(view).toMatchObject({shipping:testAddress});
 const line=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${allocation.id}`;
 const shipment=await shipping.submitTracking(a.owner.userId,allocation.id,accepted.version,{carrier:'TEST_ONLY carrier',tracking:'TEST-123',lines:[{id:line[0].id,quantity:1}]},key());
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({onHand:3,committed:2});
 await expect(shipping.confirmReceipt(buyer.userId,shipment.id,1,key())).rejects.toThrow('INVALID_TRANSITION');
 const proofKey=key(),proof={kind:'CARRIER_ACCEPTED' as const,proof:'TEST_ONLY witnessed carrier receipt'};
 await shipping.reviewCarrierEvidence(a.admin.userId,shipment.id,1,proof,proofKey);await shipping.reviewCarrierEvidence(a.admin.userId,shipment.id,1,proof,proofKey);
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({onHand:2,committed:1});
 expect(await db.stock.findUnique({where:{productId:b.product.id}})).toMatchObject({onHand:3,committed:1});
 await shipping.confirmReceipt(buyer.userId,shipment.id,2,key());
 const [notComplete]=await db.$queryRaw<{deliveredAt:Date|null}[]>`SELECT "deliveredAt" FROM "SellerAllocation" WHERE id=${allocation.id}`;expect(notComplete.deliveredAt).toBeNull();
 now=new Date('2026-11-26T10:00:00Z');
 const [other]=await db.$queryRaw<{deliveredAt:Date|null}[]>`SELECT "deliveredAt" FROM "SellerAllocation" WHERE "orderId"=${order.id} AND "partnerId"=${b.profile.id}`;expect(other.deliveredAt).toBeNull();
 await expect(shipping.submitTracking(a.owner.userId,allocation.id,shipment.allocationVersion,{carrier:'TEST_ONLY',tracking:'TEST-OVER',lines:[{id:line[0].id,quantity:2}]},key())).rejects.toThrow('INVALID_SHIPMENT_QUANTITY');
});

test('one immutable receipt attributes two suppliers exactly and duplicate confirmation reserves once',async()=>{
 const a=await protectedSupplier(),b=await protectedSupplier('101'),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db);
 const lines=[{productId:a.product.id,quantity:1},{productId:b.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId);
 expect(review.quote).toMatchObject({amountMinor:'227',subtotalMinor:'201',taxMinor:'20',shippingMinor:'7',discountMinor:'1'});
 const command={lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress};
 const [first,retry]=await Promise.all([repo.confirmProtectedOrder(buyer.userId,command,buyer.policyId),repo.confirmProtectedOrder(buyer.userId,command,buyer.policyId)]);
 expect(first).toEqual(retry);expect(first.amountMinor).toBe('227');
 const allocations=await db.$queryRaw<{partnerId:string;amount:string}[]>`SELECT "partnerId","amountMinor"::text AS amount FROM "SellerAllocation" WHERE "orderId"=${first.id}`;
 expect(allocations.map(r=>r.partnerId).sort()).toEqual([a.profile.id,b.profile.id].sort());expect(allocations.reduce((s,r)=>s+BigInt(r.amount),0n)).toBe(227n);
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({reserved:1,committed:0,onHand:3});
 await expect(repo.confirmProtectedOrder(buyer.userId,{...command,shipping:{...testAddress,city:'یزد'}},buyer.policyId)).rejects.toThrow('IDEMPOTENCY_CONFLICT');
 await expect(db.$executeRaw`UPDATE "SellerAllocation" SET "partnerId"=${b.profile.id} WHERE "orderId"=${first.id} AND "partnerId"=${a.profile.id}`).rejects.toThrow('immutable');
});

test('withdrawn supply and incomplete policy fail closed without reserving stock',async()=>{
 const a=await protectedSupplier(),buyer=await protectedBuyerPolicy(),repo=new ProtectedOrders(db),lines=[{productId:a.product.id,quantity:1}],review=await repo.review(buyer.userId,lines,buyer.policyId);
 await a.publication.revokeListingApproval(a.admin,a.listing.id,a.listing.version,'بررسی مجدد',key());
 await expect(repo.confirmProtectedOrder(buyer.userId,{lines,quoteDigest:review.digest,requestKey:key(),shipping:testAddress},buyer.policyId)).rejects.toThrow('NOT_SELLABLE');
 expect(await db.stock.findUnique({where:{productId:a.product.id}})).toMatchObject({reserved:0,committed:0});
 const missing=key();await db.$executeRaw`INSERT INTO "ProtectionPolicyRevision" (id,scope,state,definition,"createdById") VALUES (${missing},'TEST_ONLY','ACTIVE','{}'::jsonb,${buyer.userId})`;
 await expect(repo.review(buyer.userId,lines,missing)).rejects.toThrow();
});
