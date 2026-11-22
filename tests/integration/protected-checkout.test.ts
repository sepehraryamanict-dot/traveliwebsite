import {afterAll,afterEach,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {key,protectedSupplier,protectedBuyerPolicy,testAddress} from './protected-fixture';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {physicalCheckout} from '../../src/modules/commerce/infrastructure/checkout-runtime';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
afterEach(()=>vi.unstubAllEnvs());afterAll(()=>db.$disconnect());
function enable(policyId:string){vi.stubEnv('PROTECTED_COMMERCE_LAB','enabled');vi.stubEnv('PROTECTED_CHECKOUT_POLICY_ID',policyId);vi.stubEnv('PAYMENT_PROVIDER','local');}
test('protected checkout preserves Iran country and rejects foreign destination without allocation',async()=>{
 const supplier=await protectedSupplier(),buyer=await protectedBuyerPolicy();enable(buyer.policyId);
 const cart=await db.cart.create({data:{userId:buyer.userId,items:{create:{productId:supplier.product.id,quantity:1}}}});
 const service=physicalCheckout(),review=await service.review(buyer.userId);
 const input={cartVersion:cart.version,quoteDigest:review.digest,idempotencyKey:key(),shipping:{...testAddress,countryCode:'IR' as const}};
 await expect(service.confirm(buyer.userId,{...input,shipping:{...testAddress,countryCode:'TR'}})).rejects.toThrow();
 expect(await db.physicalOrder.count({where:{userId:buyer.userId}})).toBe(0);
 const order=await service.confirm(buyer.userId,input);
 expect((await db.physicalOrder.findUniqueOrThrow({where:{id:order.id}})).shipping).toMatchObject({countryCode:'IR'});
 expect((await service.confirm(buyer.userId,input)).id).toBe(order.id);
});
test('public cart accepts approved supplier goods only with an explicitly enabled active test policy',async()=>{
 const s=await protectedSupplier(),b=await protectedBuyerPolicy(),cart=new PrismaCommerceRepository(db);await expect(cart.add(b.userId,s.product.id,1)).rejects.toThrow('NOT_SELLABLE');enable(b.policyId);await cart.add(b.userId,s.product.id,1);expect((await cart.read(b.userId)).items[0]).toMatchObject({status:'READY',quantity:1});
 vi.stubEnv('NODE_ENV','production');await expect(cart.add(b.userId,s.product.id,1)).rejects.toThrow('NOT_SELLABLE');
});
test('the existing checkout runtime creates two protected allocations, clears the cart atomically and replays after the feature is disabled',async()=>{
 const a=await protectedSupplier(),b=await protectedSupplier(),buyer=await protectedBuyerPolicy();enable(buyer.policyId);
 const cart=await db.cart.create({data:{userId:buyer.userId,items:{create:[{productId:a.product.id,quantity:1},{productId:b.product.id,quantity:1}]}}});
 await expect(new PhysicalCheckoutRepository(db,localCommercePolicy()).review(buyer.userId)).rejects.toThrow('NOT_SELLABLE');
 const service=physicalCheckout(),review=await service.review(buyer.userId);expect(review.quote.amountMinor).toBe('226');const input={cartVersion:cart.version,quoteDigest:review.digest,idempotencyKey:key(),shipping:testAddress},order=await service.confirm(buyer.userId,input);
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "SellerAllocation" WHERE "orderId"=${order.id}`).toEqual([{count:2}]);expect(await db.cartItem.count({where:{cartId:cart.id}})).toBe(0);
 vi.stubEnv('PROTECTED_COMMERCE_LAB','disabled');expect((await service.confirm(buyer.userId,input)).id).toBe(order.id);await expect(service.confirm(buyer.userId,{...input,shipping:{...testAddress,city:'شیراز'}})).rejects.toThrow('IDEMPOTENCY_CONFLICT');
});
test('a cart changed after protected review cannot be confirmed with the stale digest',async()=>{
 const s=await protectedSupplier(),b=await protectedBuyerPolicy();enable(b.policyId);const cart=await db.cart.create({data:{userId:b.userId,items:{create:{productId:s.product.id,quantity:1}}}}),service=physicalCheckout(),review=await service.review(b.userId);
 await new PrismaCommerceRepository(db).change(b.userId,s.product.id,cart.version,2);await expect(service.confirm(b.userId,{cartVersion:cart.version,quoteDigest:review.digest,idempotencyKey:key(),shipping:testAddress})).rejects.toThrow('CONFLICT');expect(await db.physicalOrder.count({where:{userId:b.userId}})).toBe(0);
});
