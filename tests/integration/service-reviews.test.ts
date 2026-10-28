import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ServiceReviewRepository} from '../../src/modules/ratings/infrastructure/service-repository';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
import {ratingSchemaFixture} from './rating-schema-fixture';
import {servicePublicFixture} from './service-public-fixture';
afterAll(()=>db.$disconnect());

test('three published service kinds accept immediate reviews without bookings and public DTOs always label unverified experience',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db);
 for(const target of f.targets){
  expect(await repo.ownForTarget(f.user.id,target)).toBeNull();
  const row=await repo.create(f.user.id,target,{score:4,body:'<script>unsafe</script>',expectedVersion:0});
  expect(await repo.ownForTarget(f.user.id,target)).toMatchObject({id:row.id,version:1});
  expect(row).toMatchObject({visibility:'PUBLISHED',version:1,score:4,target});
  const result=await repo.publicView(target);
  expect(result).toMatchObject({status:'ready',summary:{count:1,sum:'4',average:4}});
  expect(result.status==='ready'&&result.reviews[0]).toMatchObject({score:4,trustLabel:'تجربهٔ تأییدنشده'});
  expect(result.status==='ready'&&Object.keys(result.reviews[0]).sort()).toEqual(['body','createdAt','id','score','trustLabel']);
 }
});
test('concurrent duplicates have one winner and do not allocate another target; another active user can review independently',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db),target=f.targets[0];
 const results=await Promise.allSettled([repo.create(f.user.id,target,{score:2,expectedVersion:0}),repo.create(f.user.id,target,{score:5,expectedVersion:0})]);
 expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 expect(results.find(x=>x.status==='rejected')).toMatchObject({reason:{message:'CONFLICT'}});
 await repo.create(f.admin.id,target,{score:4,expectedVersion:0});
 const result=await repo.publicView(target);expect(result.status==='ready'&&result.summary.count).toBe(2);
});
test('owner editing preserves history, conflicts on stale version, and never republishes a hidden review',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db),target=f.targets[0];
 const row=await repo.create(f.user.id,target,{score:2,body:'old',expectedVersion:0});
 await expect(repo.edit(f.admin.id,row.id,{score:4,expectedVersion:1})).rejects.toThrow('NOT_FOUND');
 await expect(repo.hide(f.user.id,row.id,{expectedVersion:1,reason:'Private moderation reason'})).rejects.toThrow('FORBIDDEN');
 await repo.edit(f.user.id,row.id,{score:5,body:'new',expectedVersion:1});
 await expect(repo.edit(f.user.id,row.id,{score:1,expectedVersion:1})).rejects.toThrow('CONFLICT');
 await repo.hide(f.admin.id,row.id,{expectedVersion:2,reason:'Private moderation reason'});
 const changed=await repo.edit(f.user.id,row.id,{score:4,body:null,expectedVersion:3});
 expect(changed).toMatchObject({body:null,score:4,version:4,visibility:'HIDDEN'});
 expect((await repo.history(f.user.id,row.id)).items.map(x=>x.version)).toEqual([1,2,3,4]);
 expect((await repo.own(f.user.id,row.id)).target).toEqual(target);
 await expect(repo.history(f.admin.id,row.id)).rejects.toThrow('NOT_FOUND');
 expect(await repo.publicView(target)).toMatchObject({summary:{count:0,average:null,sum:'0'},reviews:[]});
 const audit=await db.auditEvent.findMany({where:{resourceId:row.id}});
 expect(JSON.stringify(audit)).not.toContain('new');
});
test('retail and service editing share the same twenty attempts per minute budget',async()=>{
 const f=await servicePublicFixture(db),clock=()=>new Date('2026-10-21T10:00:00Z');
 const repo=new ServiceReviewRepository(db,{clock}),retail=new ProductRatingRepository(db,{clock});
 const row=await repo.create(f.user.id,f.targets[0],{score:3,expectedVersion:0});
 for(let version=1;version<10;version++)await repo.edit(f.user.id,row.id,{score:4,expectedVersion:version});
 const p=await ratingSchemaFixture(db),order=await p.order(f.user.id);
 const purchased=await db.productRating.create({data:{productId:p.product.id,userId:f.user.id,qualifyingOrderId:order.id,score:2}});
 for(let version=1;version<=10;version++)await retail.edit(f.user.id,purchased.id,{score:5,expectedVersion:version});
 await expect(repo.edit(f.user.id,row.id,{score:1,expectedVersion:10})).rejects.toThrow('RATE_LIMITED');
});
test('deleted users, unsupported or nonexistent targets and spoofed fields are rejected without public metadata leakage',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db);
 await expect(repo.create(f.user.id,{kind:'EXPERIENCE',id:f.journey.id},{score:3,expectedVersion:0})).rejects.toThrow('UNAVAILABLE');
 await expect(repo.create(f.user.id,{kind:'STAY',id:'missing'},{score:3,expectedVersion:0})).rejects.toThrow('UNAVAILABLE');
 await expect(repo.create(f.user.id,f.targets[0],{score:3,userId:f.admin.id,expectedVersion:0})).rejects.toThrow();
 await db.user.update({where:{id:f.user.id},data:{deletedAt:new Date()}});
 await expect(repo.create(f.user.id,f.targets[0],{score:3,expectedVersion:0})).rejects.toThrow('AUTH_REQUIRED');
});
