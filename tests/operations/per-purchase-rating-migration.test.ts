import {expect,test} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {execFileSync} from 'node:child_process';
import {startTestDatabase} from '../integration/setup';
import {ratingSchemaFixture} from '../integration/rating-schema-fixture';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';

test('upgrade preserves legacy scores without inventing publication history and supports new purchase reviews',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610200002_per_purchase_reviews',skipSeed:true});
 const database=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{
  const f=await ratingSchemaFixture(database),first=await f.order(),legacyId=crypto.randomUUID();
  await database.$executeRaw`INSERT INTO "ProductRating" (id,"productId","userId","qualifyingOrderId",score,version,"createdAt","updatedAt") VALUES (${legacyId},${f.product.id},${f.user.id},${first.id},2,1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`;
  const before=await database.$queryRaw`SELECT id,"productId","userId","qualifyingOrderId",score,version,"createdAt","updatedAt" FROM "ProductRating" WHERE id=${legacyId}`;
  const deploy=()=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},windowsHide:true,stdio:'pipe',timeout:60000});
  deploy();
  expect(await database.$queryRaw`SELECT id,"productId","userId","qualifyingOrderId",score,version,"createdAt","updatedAt" FROM "ProductRating" WHERE id=${legacyId}`).toEqual(before);
  expect(await database.$queryRaw`SELECT visibility,body FROM "ProductRating" WHERE id=${legacyId}`).toEqual([{visibility:null,body:null}]);
  expect(await database.$queryRaw`SELECT count(*)::int AS count FROM "ProductRatingRevision"`).toEqual([{count:0}]);
  const second=await f.order();
  const created=await database.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:second.id,score:5}});
  expect(await database.$queryRaw`SELECT visibility FROM "ProductRating" WHERE id=${created.id}`).toEqual([{visibility:'PUBLISHED'}]);
  expect(await database.productRating.count({where:{productId:f.product.id}})).toBe(2);
  deploy();
  expect(await database.productRating.count({where:{productId:f.product.id}})).toBe(2);
  expect(await database.$queryRaw`SELECT count(*)::int AS count FROM "ProductRatingRevision"`).toEqual([{count:0}]);
 }finally{await database.$disconnect();await cluster.stop();}
});

test('privacy migration preserves populated review history and does not run account redaction at deployment',async()=>{
 const cluster=await startTestDatabase({beforeMigration:'202610200004_rating_privacy_redaction',skipSeed:true});
 const database=new PrismaClient({datasources:{db:{url:cluster.url}}});
 try{
  const f=await ratingSchemaFixture(database),order=await f.order();
  const row=await database.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:3,body:'متن قبل از مهاجرت'}});
  await new ProductRatingRepository(database).edit(f.user.id,row.id,{expectedVersion:1,score:4,body:'متن ویرایش قبل از مهاجرت'});
  const before=await database.productRating.findUniqueOrThrow({where:{id:row.id}});
  const historyBefore=await database.productRatingRevision.findMany({where:{ratingId:row.id},orderBy:{version:'asc'}});
  const deploy=()=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env:{...process.env,DATABASE_URL:cluster.url},windowsHide:true,stdio:'pipe',timeout:60000});
  deploy();deploy();
  expect(await database.productRating.findUniqueOrThrow({where:{id:row.id}})).toEqual(before);
  expect(await database.productRatingRevision.findMany({where:{ratingId:row.id},orderBy:{version:'asc'}})).toEqual(historyBefore);
  expect((await database.user.findUniqueOrThrow({where:{id:f.user.id}})).deletedAt).toBeNull();
  await expect(database.productRatingRevision.update({where:{id:historyBefore[0].id},data:{body:null}})).rejects.toThrow('append-only');
 }finally{await database.$disconnect();await cluster.stop();}
});
