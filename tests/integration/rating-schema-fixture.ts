import type {PrismaClient,ProductStorefront} from '@prisma/client';

/** Persistence fixture only; does not exercise checkout or prove service eligibility. */
export async function ratingSchemaFixture(client:PrismaClient,storefront:ProductStorefront='TRAVEL_SHOP') {
  const key=crypto.randomUUID();
  const user=await client.user.create({data:{id:key,name:'خریدار آزمون',email:`${key}@example.test`}});
  const category=await client.productCategory.create({data:{id:key,storefront,slug:key,name:'دسته آزمون'}});
  const product=await client.product.create({data:{sku:key,storefront,categoryId:category.id,slug:key,title:'کالای آزمون',body:'Fixture only',createdById:user.id,stock:{create:{onHand:10}}}});
  async function order(buyerId=user.id) {
    const id=crypto.randomUUID();
    return client.physicalOrder.create({data:{id,number:id,userId:buyerId,idempotencyKey:id,requestHash:id,snapshot:{},shipping:{},subtotalMinor:100n,taxMinor:0n,shippingMinor:0n,amountMinor:100n,currency:'IRR',policyVersion:'test-only',provider:'local',providerReference:id,expiresAt:new Date('2099-01-01'),status:'PAID',paymentStatus:'PAID',items:{create:{productId:product.id,quantity:1,snapshot:{},state:'COMMITTED'}},operation:{create:{fulfillment:'DELIVERED',carrier:'Fixture carrier',tracking:id,deliveryEvidence:'Explicit test-only delivery evidence'}}}});
  }
  return {user,product,order};
}
