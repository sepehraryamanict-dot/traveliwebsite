import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {serviceReviewSchemaFixture} from './service-review-fixture';
afterAll(()=>db.$disconnect());

test('service targets with identical textual ids stay independent and each user has one review per typed target',async()=>{
 const f=await serviceReviewSchemaFixture(db);
 for(const target of [{accommodationId:f.stay.id},{contentId:f.tour.id},{narrativeId:f.experience.id}]){
  expect((await f.insert(target))[0]).toMatchObject({visibility:'PUBLISHED',version:1});
  await expect(f.insert(target)).rejects.toThrow();
 }
 const other=await serviceReviewSchemaFixture(db);
 expect(await f.insert({accommodationId:f.stay.id},5,null,other.user.id)).toHaveLength(1);
});
test('database enforces one real target, score bounds and body bounds',async()=>{
 const f=await serviceReviewSchemaFixture(db);
 for(const target of [{},{accommodationId:f.stay.id,contentId:f.tour.id},{narrativeId:'missing-service'}])await expect(f.insert(target)).rejects.toThrow();
 for(const score of [0,6])await expect(f.insert({accommodationId:f.stay.id},score)).rejects.toThrow();
 await expect(f.insert({accommodationId:f.stay.id},4,'x'.repeat(4001))).rejects.toThrow();
 expect(await f.insert({accommodationId:f.stay.id},1,'x'.repeat(4000))).toHaveLength(1);
});
test('articles and journey narratives cannot become service review targets, nor can targets change their kind afterwards',async()=>{
 const f=await serviceReviewSchemaFixture(db),key=crypto.randomUUID();
 const article=await db.content.create({data:{kind:'articles',slug:key,title:'Draft',body:'test',createdById:f.user.id}});
 const journey=await db.narrative.create({data:{kind:'JOURNEY',slug:key,definition:{kind:'JOURNEY',locale:'fa',slug:key},createdById:f.user.id}});
 await expect(f.insert({contentId:article.id})).rejects.toThrow();
 await expect(f.insert({narrativeId:journey.id})).rejects.toThrow();
 await f.insert({contentId:f.tour.id});await f.insert({narrativeId:f.experience.id});
 await expect(db.content.update({where:{id:f.tour.id},data:{kind:'articles'}})).rejects.toThrow();
 await expect(db.narrative.update({where:{id:f.experience.id},data:{kind:'JOURNEY'}})).rejects.toThrow();
});
test('owner and target are immutable and history is append-only with only a pending-owner-deletion text exception',async()=>{
 const f=await serviceReviewSchemaFixture(db),other=await serviceReviewSchemaFixture(db);
 const [review]=await f.insert({accommodationId:f.stay.id},4,'current');
 await expect(db.$executeRaw`UPDATE "ServiceReview" SET "userId"=${other.user.id} WHERE id=${review.id}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "ServiceReview" SET "accommodationId"=${other.stay.id} WHERE id=${review.id}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "ServiceReview" SET visibility='INVALID' WHERE id=${review.id}`).rejects.toThrow();
 await expect(db.$executeRaw`UPDATE "ServiceReview" SET version=0 WHERE id=${review.id}`).rejects.toThrow();
 const revision=crypto.randomUUID();
 await db.$executeRaw`INSERT INTO "ServiceReviewRevision" (id,"reviewId",version,score,body,visibility,kind,"sourceUpdatedAt","recordedById") VALUES (${revision},${review.id},1,4,'history','PUBLISHED','BASELINE',CURRENT_TIMESTAMP AT TIME ZONE 'UTC',${f.user.id})`;
 const before=await db.$queryRaw<Record<string,unknown>[]>`SELECT * FROM "ServiceReviewRevision" WHERE id=${revision}`;
 await expect(db.$executeRaw`UPDATE "ServiceReviewRevision" SET body=NULL WHERE id=${revision}`).rejects.toThrow('append-only');
 await expect(db.$executeRaw`DELETE FROM "ServiceReviewRevision" WHERE id=${revision}`).rejects.toThrow('append-only');
 await db.user.update({where:{id:f.user.id},data:{deletedAt:new Date()}});
 await db.dataRequest.create({data:{userId:other.user.id,kind:'DELETE'}});
 await expect(db.$executeRaw`UPDATE "ServiceReviewRevision" SET body=NULL WHERE id=${revision}`).rejects.toThrow('append-only');
 await db.$transaction(async tx=>{
  await tx.user.update({where:{id:f.user.id},data:{deletedAt:new Date()}});
  await tx.dataRequest.create({data:{userId:f.user.id,kind:'DELETE'}});
  await tx.$executeRaw`UPDATE "ServiceReviewRevision" SET body=NULL WHERE id=${revision}`;
 });
 const after=await db.$queryRaw<Record<string,unknown>[]>`SELECT * FROM "ServiceReviewRevision" WHERE id=${revision}`;
 expect(after).toEqual([{...before[0],body:null}]);
 await expect(db.$executeRaw`UPDATE "ServiceReviewRevision" SET score=2 WHERE id=${revision}`).rejects.toThrow('append-only');
});
