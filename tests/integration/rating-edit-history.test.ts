import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ratingSchemaFixture} from './rating-schema-fixture';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
afterAll(()=>db.$disconnect());
async function fixture(){
 const f=await ratingSchemaFixture(db),order=await f.order();
 const row=await db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:2,body:'نظر اولیه',createdAt:new Date('2010-01-01'),updatedAt:new Date('2010-01-02')}});
 const repository=new ProductRatingRepository(db);
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 return {...f,row,repository,admin};
}
test('the owner edits an old purchase without a time limit and retains exact before/after snapshots',async()=>{
 const f=await fixture();
 expect((await f.repository.history(f.user.id,f.row.id)).items).toEqual([]);
 expect(await f.repository.edit(f.user.id,f.row.id,{score:5,expectedVersion:1,body:'نظر جدید'})).toMatchObject({score:5,body:'نظر جدید',version:2,visibility:'PUBLISHED'});
 const history=await f.repository.history(f.user.id,f.row.id);
 expect(history.items.map(row=>({version:row.version,score:row.score,body:row.body,kind:row.kind}))).toEqual([{version:1,score:2,body:'نظر اولیه',kind:'BASELINE'},{version:2,score:5,body:'نظر جدید',kind:'EDIT'}]);
 expect(history.items[0].sourceUpdatedAt).toEqual(new Date('2010-01-02'));
 expect(history.items[0].recordedAt.getTime()).toBeGreaterThan(Date.now()-60000);
 expect(history.items[0].recordedAt.getTime()).toBeLessThan(Date.now()+1000);
 expect(await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).toMatchObject({qualifyingOrderId:f.row.qualifyingOrderId,createdAt:f.row.createdAt});
 expect(await db.auditEvent.count({where:{resourceId:f.row.id,action:'rating.edited'}})).toBe(1);
});
test('another user and a non-owner admin cannot edit or read private history',async()=>{
 const f=await fixture(),other=await ratingSchemaFixture(db);
 for(const actorId of [other.user.id,f.admin.id]){
  await expect(f.repository.edit(actorId,f.row.id,{score:5,expectedVersion:1})).rejects.toThrow('NOT_FOUND');
  await expect(f.repository.history(actorId,f.row.id)).rejects.toThrow('NOT_FOUND');
 }
 expect(await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).toMatchObject({score:2,version:1});
});
test('editing never republishes a hidden review and moderation requires a fresh admin role',async()=>{
 const f=await fixture();
 await expect(f.repository.hide(f.user.id,f.row.id,{expectedVersion:1,reason:'بررسی مدیریتی نظر'})).rejects.toThrow('FORBIDDEN');
 await f.repository.hide(f.admin.id,f.row.id,{expectedVersion:1,reason:'بررسی مدیریتی نظر'});
 expect(await f.repository.edit(f.user.id,f.row.id,{score:4,body:'ویرایش پس از بررسی',expectedVersion:2})).toMatchObject({visibility:'HIDDEN',score:4,version:3});
 expect((await f.repository.history(f.user.id,f.row.id)).items.map(row=>row.kind)).toEqual(['BASELINE','HIDE','EDIT']);
 const history=await f.repository.history(f.user.id,f.row.id);
 expect(history.items.every(row=>!('recordedById' in row)&&!('reason' in row))).toBe(true);
});
test('two stale concurrent edits yield one revision and one conflict without losing either baseline or audit',async()=>{
 const f=await fixture();
 const results=await Promise.allSettled([f.repository.edit(f.user.id,f.row.id,{score:3,expectedVersion:1}),f.repository.edit(f.user.id,f.row.id,{score:4,expectedVersion:1})]);
 expect(results.filter(row=>row.status==='fulfilled')).toHaveLength(1);
 const failure=results.find(row=>row.status==='rejected');
 expect(failure?.status==='rejected'&&failure.reason.message).toContain('CONFLICT');
 expect((await f.repository.history(f.user.id,f.row.id)).items.map(row=>row.version)).toEqual([1,2]);
 expect(await db.auditEvent.count({where:{resourceId:f.row.id,action:'rating.edited'}})).toBe(1);
});
test('score-only edits retain text, client publication overrides are rejected, and deleted users lose write/history access',async()=>{
 const f=await fixture();
 expect(await f.repository.edit(f.user.id,f.row.id,{score:3,expectedVersion:1})).toMatchObject({body:'نظر اولیه'});
 await expect(f.repository.edit(f.user.id,f.row.id,{score:3,expectedVersion:2,visibility:'PUBLISHED'})).rejects.toThrow();
 await db.user.update({where:{id:f.user.id},data:{deletedAt:new Date()}});
 await expect(f.repository.edit(f.user.id,f.row.id,{score:4,expectedVersion:2})).rejects.toThrow('AUTH_REQUIRED');
 await expect(f.repository.history(f.user.id,f.row.id)).rejects.toThrow('AUTH_REQUIRED');
});
test('history is immutable and paginated, and editing keeps a legacy unknown visibility unchanged',async()=>{
 const f=await fixture();await db.$executeRaw`UPDATE "ProductRating" SET visibility=NULL WHERE id=${f.row.id}`;
 await f.repository.edit(f.user.id,f.row.id,{score:3,expectedVersion:1});
 await f.repository.edit(f.user.id,f.row.id,{score:4,expectedVersion:2});
 const page=await f.repository.history(f.user.id,f.row.id,{limit:2});
 expect(page.items.map(row=>row.version)).toEqual([1,2]);expect(page.nextAfterVersion).toBe(2);
 expect((await f.repository.history(f.user.id,f.row.id,{afterVersion:2,limit:2})).items.map(row=>row.version)).toEqual([3]);
 await expect(db.$executeRaw`UPDATE "ProductRatingRevision" SET score=1 WHERE "ratingId"=${f.row.id}`).rejects.toThrow();
 await expect(db.$executeRaw`DELETE FROM "ProductRatingRevision" WHERE "ratingId"=${f.row.id}`).rejects.toThrow();
 expect((await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).visibility).toBeNull();
});
test('time-unlimited editing still enforces a persisted frequency limit and allows a new window',async()=>{
 const f=await fixture();let now=new Date('2026-10-20T12:00:00Z');
 const repository=new ProductRatingRepository(db,{clock:()=>now,writeLimit:2,windowMs:60000});
 await repository.edit(f.user.id,f.row.id,{score:3,expectedVersion:1});
 await repository.edit(f.user.id,f.row.id,{score:4,expectedVersion:2});
 await expect(repository.edit(f.user.id,f.row.id,{score:5,expectedVersion:3})).rejects.toThrow('RATE_LIMITED');
 expect((await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).version).toBe(3);
 now=new Date(now.getTime()+60000);
 expect(await repository.edit(f.user.id,f.row.id,{score:5,expectedVersion:3})).toMatchObject({score:5,version:4});
});
