import {expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {startTestDatabase} from '../integration/setup';
import {ratingSchemaFixture} from '../integration/rating-schema-fixture';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';

test('service-review upgrade preserves purchase reviews, history and user data, and repeated deployment has no data side effects',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610210001_service_reviews',skipSeed:true});
 const db=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{
  const f=await ratingSchemaFixture(db),order=await f.order();
  const review=await db.productRating.create({data:{productId:f.product.id,userId:f.user.id,qualifyingOrderId:order.id,score:3,body:'Existing purchase review'}});
  await new ProductRatingRepository(db).edit(f.user.id,review.id,{score:4,body:'Existing edited purchase review',expectedVersion:1});
  const before=await db.productRating.findUniqueOrThrow({where:{id:review.id}});
  const history=await db.productRatingRevision.findMany({where:{ratingId:review.id},orderBy:{version:'asc'}});
  const owner=await db.user.findUniqueOrThrow({where:{id:f.user.id}});
  const deploy=()=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},windowsHide:true,stdio:'pipe',timeout:60000});
  deploy();deploy();
  expect(await db.productRating.findUniqueOrThrow({where:{id:review.id}})).toEqual(before);
  expect(await db.productRatingRevision.findMany({where:{ratingId:review.id},orderBy:{version:'asc'}})).toEqual(history);
  expect(await db.user.findUniqueOrThrow({where:{id:f.user.id}})).toEqual(owner);
  expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "ServiceReview"`).toEqual([{count:0}]);
  expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "ServiceReviewRevision"`).toEqual([{count:0}]);
 }finally{await db.$disconnect();await cluster.stop();}
});
