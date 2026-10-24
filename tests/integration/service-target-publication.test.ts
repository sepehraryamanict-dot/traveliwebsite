import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ServiceReviewRepository} from '../../src/modules/ratings/infrastructure/service-repository';
import {servicePublicFixture} from './service-public-fixture';
afterAll(()=>db.$disconnect());

test('a published legacy tour slug accepted by its reader also accepts service reviews',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db);
 // Historical content permits repeated hyphens, unlike the newer stay slug schema.
 await db.content.update({where:{id:f.tour.id},data:{slug:'legacy--'+crypto.randomUUID()}});
 expect(await repo.publicView(f.targets[1])).toMatchObject({status:'ready'});
 expect(await repo.create(f.user.id,f.targets[1],{score:4,expectedVersion:0})).toMatchObject({score:4});
});
test('experience reviews respect published parent visibility, while a draft edit alone does not withdraw the published service',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db),target=f.targets[2];
 await repo.create(f.user.id,target,{score:5,expectedVersion:0});
 await f.narratives.mutate(f.admin.id,f.experience.id,f.experience.version,{kind:'edit',input:{...f.experience,title:'Unpublished draft title'}});
 expect(await repo.publicView(target)).toMatchObject({status:'ready',summary:{count:1,average:5}});
 await f.narratives.mutate(f.admin.id,f.journey.id,f.journey.version,{kind:'move',next:'Archived'});
 expect(await repo.publicView(target)).toEqual({status:'unavailable'});
 await expect(repo.create(f.admin.id,target,{score:4,expectedVersion:0})).rejects.toThrow('UNAVAILABLE');
 const row=(await repo.listOwn(f.user.id)).items[0];
 expect(await repo.edit(f.user.id,row.id,{score:2,expectedVersion:1})).toMatchObject({version:2});
});
test('withdrawal committed before a blocked creation finishes prevents the new service review',async()=>{
 const f=await servicePublicFixture(db),repo=new ServiceReviewRepository(db);
 let locked!:()=>void,release!:()=>void;
 const ready=new Promise<void>(resolve=>{locked=resolve;}),gate=new Promise<void>(resolve=>{release=resolve;});
 const withdrawal=db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM "Accommodation" WHERE id=${f.stay.id} FOR UPDATE`;
  locked();await gate;
  await tx.accommodation.update({where:{id:f.stay.id},data:{publishedAt:null,publishedSlug:null,publishedRevisionId:null}});
 });
 await ready;
 const creation=repo.create(f.user.id,f.targets[0],{score:5,expectedVersion:0});
 release();await withdrawal;
 await expect(creation).rejects.toThrow('UNAVAILABLE');
 expect(await db.serviceReview.count({where:{accommodationId:f.stay.id}})).toBe(0);
});
