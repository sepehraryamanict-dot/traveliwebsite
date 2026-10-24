import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ratingSchemaFixture} from './rating-schema-fixture';
import {ProductRatingRepository} from '../../src/modules/ratings/infrastructure/repository';
import {requestData,processDataRequest,downloadExport} from '../../src/modules/privacy/service';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';

afterAll(()=>db.$disconnect());
async function fixture(storefront:'TRAVEL_SHOP'|'SOUVENIR_SHOP'='TRAVEL_SHOP'){
 const f=await ratingSchemaFixture(db,storefront),order=await f.order();
 const row=await db.productRating.create({data:{userId:f.user.id,productId:f.product.id,qualifyingOrderId:order.id,score:2,body:'متن خصوصی اولیه'}});
 const repository=new ProductRatingRepository(db);
 await repository.edit(f.user.id,row.id,{score:5,body:'متن خصوصی ویرایش شده',expectedVersion:1});
 return {...f,row,repository};
}

async function publishFixtureProduct(productId:string){
 const administrator=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 const product=await db.product.findUniqueOrThrow({where:{id:productId}});
 if(product.storefront==='SOUVENIR_SHOP')await db.souvenirProfile.create({data:{productId,destinationSlug:'fixture-city',destinationName:'شهر آزمون',maker:'سازنده آزمون',originStory:'فقط داده آزمون',productionMethod:'دستی',kind:'HANDCRAFT'}});
 const service=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 const actor={id:administrator.id,roles:['Admin']};
 let item=await service.get(actor,productId);
 for(const state of ['Internal Review','Approved','Published'] as const)item=await service.move(actor,productId,item.version,state);
}

test('privacy export includes only own reviews and revision text without private moderator metadata',async()=>{
 const f=await fixture(),other=await fixture();
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 await f.repository.hide(admin.id,f.row.id,{expectedVersion:2,reason:'INTERNAL_MODERATOR_REASON_NOT_FOR_EXPORT'});
 const request=await requestData(f.user.id,'EXPORT');await processDataRequest(request.id);
 const result=await downloadExport(request.id,f.user.id) as unknown as {productRatings:{id:string;body:string;revisions:{body:string;version:number}[]}[]};
 expect(result.productRatings).toHaveLength(1);
 expect(result.productRatings[0]).toMatchObject({id:f.row.id,body:'متن خصوصی ویرایش شده'});
 expect(result.productRatings[0].revisions.map(row=>({version:row.version,body:row.body}))).toEqual([{version:1,body:'متن خصوصی اولیه'},{version:2,body:'متن خصوصی ویرایش شده'},{version:3,body:'متن خصوصی ویرایش شده'}]);
 const serialized=JSON.stringify(result);
 expect(serialized).not.toContain(other.row.id);
 expect(serialized).not.toContain('INTERNAL_MODERATOR_REASON_NOT_FOR_EXPORT');
 expect(serialized).not.toContain('recordedById');
 await expect(downloadExport(request.id,other.user.id)).rejects.toThrow('FORBIDDEN');
});

test('account deletion erases only its review text while preserving numeric history and financial evidence',async()=>{
 const f=await fixture(),other=await fixture();
 const before=await db.productRatingRevision.findMany({where:{ratingId:f.row.id},orderBy:{version:'asc'}});
 const otherBefore=await db.productRatingRevision.findMany({where:{ratingId:other.row.id},orderBy:{version:'asc'}});
 const orderBefore=await db.physicalOrder.findUniqueOrThrow({where:{id:f.row.qualifyingOrderId}});
 const exported=await requestData(f.user.id,'EXPORT');await processDataRequest(exported.id);
 const request=await requestData(f.user.id,'DELETE');await processDataRequest(request.id);await processDataRequest(request.id);
 expect(await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).toMatchObject({body:null,visibility:'HIDDEN',score:5,version:2});
 const after=await db.productRatingRevision.findMany({where:{ratingId:f.row.id},orderBy:{version:'asc'}});
 expect(after).toEqual(before.map(row=>({...row,body:null})));
 expect(await db.productRatingRevision.findMany({where:{ratingId:other.row.id},orderBy:{version:'asc'}})).toEqual(otherBefore);
 expect(await db.physicalOrder.findUniqueOrThrow({where:{id:f.row.qualifyingOrderId}})).toEqual(orderBefore);
 expect((await db.dataRequest.findUniqueOrThrow({where:{id:exported.id}})).result).toBeNull();
 await expect(f.repository.edit(f.user.id,f.row.id,{score:1,expectedVersion:2})).rejects.toThrow('AUTH_REQUIRED');
 await expect(f.repository.history(f.user.id,f.row.id)).rejects.toThrow('AUTH_REQUIRED');
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 await expect(f.repository.hide(admin.id,f.row.id,{expectedVersion:2,reason:'بعد از حذف حساب'})).rejects.toThrow('NOT_FOUND');
 expect(await db.auditEvent.count({where:{actorId:f.user.id,action:'privacy.reviews.redacted',resourceId:request.id}})).toBe(1);
});

test('append-only history does not allow arbitrary edits, active-owner redaction, or deletion',async()=>{
 const f=await fixture();
 const revision=await db.productRatingRevision.findFirstOrThrow({where:{ratingId:f.row.id}});
 await expect(db.productRatingRevision.update({where:{id:revision.id},data:{body:null}})).rejects.toThrow('append-only');
 await expect(db.productRatingRevision.update({where:{id:revision.id},data:{score:1}})).rejects.toThrow('append-only');
 await expect(db.productRatingRevision.delete({where:{id:revision.id}})).rejects.toThrow('append-only');
 const request=await requestData(f.user.id,'DELETE');await processDataRequest(request.id);
 await expect(db.productRatingRevision.update({where:{id:revision.id},data:{body:'متن بازگردانی ممنوع'}})).rejects.toThrow('append-only');
 await expect(db.productRatingRevision.update({where:{id:revision.id},data:{score:1}})).rejects.toThrow('append-only');
});

test('an edit racing account deletion cannot leave text or a public contribution behind',async()=>{
 const f=await fixture(),request=await requestData(f.user.id,'DELETE');
 const results=await Promise.allSettled([f.repository.edit(f.user.id,f.row.id,{score:4,body:'نباید پس از حذف بماند',expectedVersion:2}),processDataRequest(request.id)]);
 expect(results[1].status).toBe('fulfilled');
 expect((await db.user.findUniqueOrThrow({where:{id:f.user.id}})).deletedAt).not.toBeNull();
 expect(await db.productRating.findUniqueOrThrow({where:{id:f.row.id}})).toMatchObject({body:null,visibility:'HIDDEN'});
 expect(await db.productRatingRevision.count({where:{ratingId:f.row.id,body:{not:null}}})).toBe(0);
});

test('deleting a moderator never erases another owners review history recorded by that moderator',async()=>{
 const owner=await fixture(),moderator=await fixture();
 await db.roleAssignment.create({data:{userId:moderator.user.id,role:'Admin'}});
 await owner.repository.hide(moderator.user.id,owner.row.id,{expectedVersion:2,reason:'فقط مالک نظر تعیین کننده است'});
 const before=await db.productRatingRevision.findMany({where:{ratingId:owner.row.id},orderBy:{version:'asc'}});
 expect(before.some(row=>row.recordedById===moderator.user.id)).toBe(true);
 const request=await requestData(moderator.user.id,'DELETE');await processDataRequest(request.id);
 expect(await db.productRatingRevision.findMany({where:{ratingId:owner.row.id},orderBy:{version:'asc'}})).toEqual(before);
 expect((await db.productRating.findUniqueOrThrow({where:{id:owner.row.id}})).body).toBe('متن خصوصی ویرایش شده');
});

test('public view excludes hidden, legacy unknown, deleted owners and unsupported or unpublished products',async()=>{
 const f=await fixture();
 await publishFixtureProduct(f.product.id);
 for(const [score,visibility] of [[1,'HIDDEN'],[3,null],[1,'PUBLISHED']] as const){
  const order=await f.order();
  const row=await db.productRating.create({data:{productId:f.product.id,userId:f.user.id,qualifyingOrderId:order.id,score,visibility}});
  if(visibility==='PUBLISHED')await db.productRating.update({where:{id:row.id},data:{body:'متن دوم'}});
 }
 const view=await f.repository.publicView(f.product.id);
 expect(view.summary).toEqual({count:2,sum:'6',average:3});
 expect(view.items).toHaveLength(2);
 expect(view.items.find(row=>row.id===f.row.id)).toMatchObject({score:5,body:'متن خصوصی ویرایش شده'});
 expect(JSON.stringify(view)).not.toContain(f.user.id);
 expect(JSON.stringify(view)).not.toContain('qualifyingOrderId');
 expect((await f.repository.publicView(f.product.id,{limit:1})).items).toHaveLength(1);
 const request=await requestData(f.user.id,'DELETE');await processDataRequest(request.id);
 expect(await f.repository.publicView(f.product.id)).toEqual({summary:{count:0,sum:'0',average:null},items:[]});
 // Even an inconsistent legacy PUBLISHED flag cannot bypass the deleted-owner filter.
 await db.productRating.update({where:{id:f.row.id},data:{visibility:'PUBLISHED'}});
 expect((await f.repository.publicView(f.product.id)).summary.count).toBe(0);
 const draft=await fixture();
 expect((await draft.repository.publicView(draft.product.id)).summary.count).toBe(0);
 const key=crypto.randomUUID();
 const category=await db.productCategory.create({data:{id:key,storefront:'JEWELI',slug:key,name:'بدون امتیاز عمومی'}});
 const unsupported=await db.product.create({data:{sku:key,storefront:'JEWELI',categoryId:category.id,slug:key,title:'جواهر آزمون',body:'fixture',createdById:draft.user.id,stock:{create:{onHand:1}}}});
 await publishFixtureProduct(unsupported.id);
 await db.physicalOrderItem.create({data:{orderId:draft.row.qualifyingOrderId,productId:unsupported.id,quantity:1,snapshot:{},state:'COMMITTED'}});
 await db.productRating.create({data:{productId:unsupported.id,userId:draft.user.id,qualifyingOrderId:draft.row.qualifyingOrderId,score:5}});
 expect((await f.repository.publicView(unsupported.id)).summary.count).toBe(0);
});

test('published souvenir reviews use the same active-owner and visibility scope',async()=>{
 const f=await fixture('SOUVENIR_SHOP');
 await publishFixtureProduct(f.product.id);
 expect((await f.repository.publicView(f.product.id)).summary).toEqual({count:1,sum:'5',average:5});
 const request=await requestData(f.user.id,'DELETE');await processDataRequest(request.id);
 expect((await f.repository.publicView(f.product.id)).summary).toEqual({count:0,sum:'0',average:null});
});
