import type {PrismaClient,ProductStorefront} from '@prisma/client';

/** Persistence fixture only; does not exercise checkout or prove service eligibility. */
export async function ratingSchemaFixture(client:PrismaClient,storefront:ProductStorefront='TRAVEL_SHOP') {
  const key=crypto.randomUUID();
  const user=await client.user.create({data:{id:key,name:'خریدار آزمون',email:`${key}@example.test`}});
  const category=await client.productCategory.create({data:{id:key,storefront,slug:key,name:'دسته آزمون'}});
  const product=await client.product.create({data:{sku:key,storefront,categoryId:category.id,slug:key,title:'کالای آزمون',body:'Fixture only',createdById:user.id,stock:{create:{onHand:10}}}});
  async function order(buyerId=user.id) {
    const id=crypto.randomUUID();
    // The current generated Client also inserts defaults for new columns. Historical
    // migration fixtures must insert only the columns that existed at that point.
    return client.$transaction(async tx=>{
      await tx.$executeRaw`INSERT INTO "PhysicalOrder" (id,number,"userId","idempotencyKey","requestHash",snapshot,shipping,"subtotalMinor","taxMinor","shippingMinor","amountMinor",currency,"policyVersion",provider,"providerReference","expiresAt",status,"paymentStatus") VALUES (${id},${id},${buyerId},${id},${id},'{}'::jsonb,'{}'::jsonb,100,0,0,100,'IRR','test-only','local',${id},TIMESTAMP '2099-01-01','PAID','PAID')`;
      await tx.physicalOrderItem.create({data:{orderId:id,productId:product.id,quantity:1,snapshot:{},state:'COMMITTED'}});
      await tx.physicalOrderOperation.create({data:{orderId:id,fulfillment:'DELIVERED',carrier:'Fixture carrier',tracking:id,deliveryEvidence:'Explicit test-only delivery evidence'}});
      return tx.physicalOrder.findUniqueOrThrow({where:{id},omit:{discountMinor:true}});
    });
  }
  return {user,product,order};
}
