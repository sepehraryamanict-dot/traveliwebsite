import {expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {startTestDatabase} from '../integration/setup';
import {ratingSchemaFixture} from '../integration/rating-schema-fixture';
test('editorial migration preserves populated retail rows and repeated deploy is safe',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610240001_product_editorial',skipSeed:true}),db=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{
  const f=await ratingSchemaFixture(db),order=await f.order(),rating=await db.productRating.create({data:{productId:f.product.id,userId:f.user.id,qualifyingOrderId:order.id,score:4,body:'Existing review'}});
  const before=await db.product.findUniqueOrThrow({where:{id:f.product.id}}),stock=await db.stock.findUniqueOrThrow({where:{productId:f.product.id}});
  for(let i=0;i<2;i++)execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},stdio:'pipe',windowsHide:true,timeout:60000});
  expect(await db.product.findUniqueOrThrow({where:{id:f.product.id}})).toEqual(before);
  expect(await db.stock.findUniqueOrThrow({where:{productId:f.product.id}})).toEqual(stock);
  expect(await db.productRating.findUniqueOrThrow({where:{id:rating.id}})).toEqual(rating);
  expect(await db.physicalOrder.findUniqueOrThrow({where:{id:order.id},omit:{discountMinor:true}})).toEqual(order);
  expect((await db.physicalOrder.findUniqueOrThrow({where:{id:order.id},select:{discountMinor:true}})).discountMinor).toBe(0n);
  expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "EvaluationProfile"`).toEqual([{count:0}]);
  expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "ProductEditorial"`).toEqual([{count:0}]);
 }finally{await db.$disconnect();await cluster.stop();}
});
