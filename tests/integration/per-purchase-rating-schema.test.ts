import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ratingSchemaFixture} from './rating-schema-fixture';

afterAll(()=>db.$disconnect());

test('two purchases of the same product by the same buyer retain independent scores',async()=>{
  const f=await ratingSchemaFixture(db),first=await f.order(),second=await f.order();
  await db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:first.id,score:2}});
  await db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:second.id,score:5}});
  expect(await db.productRating.findMany({where:{productId:f.product.id},select:{qualifyingOrderId:true,score:true},orderBy:{score:'asc'}})).toEqual([{qualifyingOrderId:first.id,score:2},{qualifyingOrderId:second.id,score:5}]);
});

test('concurrent duplicate submissions for one purchased product allow only one row',async()=>{
  const f=await ratingSchemaFixture(db),order=await f.order();
  const data={userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:4};
  const results=await Promise.allSettled([db.productRating.create({data}),db.productRating.create({data})]);
  expect(results.filter(result=>result.status==='fulfilled')).toHaveLength(1);
  expect(results.filter(result=>result.status==='rejected')).toHaveLength(1);
  expect(await db.productRating.count({where:{qualifyingOrderId:order.id,productId:f.product.id}})).toBe(1);
});

test('new purchase reviews default to published and can store independent text and hidden state',async()=>{
  const f=await ratingSchemaFixture(db),order=await f.order();
  const row=await db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:3}});
  expect(await db.$queryRaw`SELECT visibility,body FROM "ProductRating" WHERE id=${row.id}`).toEqual([{visibility:'PUBLISHED',body:null}]);
  await db.$executeRaw`UPDATE "ProductRating" SET body=${'تجربه همین خرید'},visibility='HIDDEN' WHERE id=${row.id}`;
  expect(await db.$queryRaw`SELECT body,visibility FROM "ProductRating" WHERE id=${row.id}`).toEqual([{body:'تجربه همین خرید',visibility:'HIDDEN'}]);
  await expect(db.$executeRaw`UPDATE "ProductRating" SET visibility='CLIENT_APPROVED' WHERE id=${row.id}`).rejects.toThrow();
  await expect(db.$executeRaw`UPDATE "ProductRating" SET body=${'x'.repeat(4001)} WHERE id=${row.id}`).rejects.toThrow();
});

test('changing cardinality retains ownership, order line and score database constraints',async()=>{
  const f=await ratingSchemaFixture(db),order=await f.order();
  const other=await db.user.create({data:{id:crypto.randomUUID(),name:'دیگر',email:`${crypto.randomUUID()}@example.test`}});
  await expect(db.productRating.create({data:{userId:other.id,productId:f.product.id,qualifyingOrderId:order.id,score:4}})).rejects.toThrow();
  await expect(db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:6}})).rejects.toThrow();
  const otherProduct=await ratingSchemaFixture(db);
  await expect(db.productRating.create({data:{userId:f.user.id,productId:otherProduct.product.id,qualifyingOrderId:order.id,score:4}})).rejects.toThrow();
});
