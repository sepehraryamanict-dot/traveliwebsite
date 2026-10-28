import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerPublication} from '../../src/modules/partners/infrastructure/publication';
import {PublishedPartners} from '../../src/modules/partners/infrastructure/published';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {servicePublicFixture} from './service-public-fixture';
import {readPublishedStay} from '../../src/modules/accommodations/infrastructure/published';
import {requestData,processDataRequest} from '../../src/modules/privacy/service';
import {ratingSchemaFixture} from './rating-schema-fixture';

afterAll(()=>db.$disconnect());const key=()=>crypto.randomUUID();
async function approved(input:unknown=partnerGoodsInput){
 const f=await partnerFixture(input);let a=f.application;
 a=await f.service.submitApplication(f.owner,a.id,a.version,key());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',key());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',key());a=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','همکاری مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{orderBy:{version:'desc'},take:1}}});
 const publication=new PartnerPublication(db,{eliUserId:f.eli.userId}),publicRead=new PublishedPartners(db);
 return {...f,profile,publication,publicRead};
}
async function product(f:Awaited<ReturnType<typeof approved>>,slug?:string){
 const k='supply-'+key(),category=await db.productCategory.create({data:{id:k,storefront:'SOUVENIR_SHOP',slug:k,name:'سفال'}}),actor={id:f.admin.userId,roles:['Admin']};
 const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let p=await products.create(actor,{sku:k,slug:slug??k,storefront:'SOUVENIR_SHOP',categoryId:category.id,title:'سفال مصوب',body:'معرفی عمومی',specifications:[],priceMinor:'10000',currency:'IRR',souvenir:{destinationSlug:'yazd',destinationName:'یزد',maker:'کارگاه',originStory:'روایت عمومی',productionMethod:'دست‌ساز',kind:'HANDCRAFT',authenticityStatus:'UNVERIFIED'}});
 for(const next of ['Internal Review','Approved'] as const)p=await products.move(actor,p.id,p.version,next);
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}});
 return {p,products,actor,target:{kind:'PRODUCT' as const,id:p.id,revisionId:revision.id}};
}
async function publishProfile(f:Awaited<ReturnType<typeof approved>>){return f.publication.publishProfile(f.admin,f.profile.id,f.profile.revisions[0].id,f.profile.version,key());}

test('profile publication uses only approved snapshot; later draft/approval waits for explicit publication and leaks no private contact',async()=>{
 const f=await approved(),profile=await publishProfile(f);
 const before=await f.publicRead.readPartnerPublic(profile.slug);expect(before).toMatchObject({businessName:'کارگاه خصوصی'});expect(JSON.stringify(before)).not.toContain('private@example.test');
 let changed=await f.service.saveApplication(f.owner,null,0,{...partnerGoodsInput,businessName:'نام جدید'},key());
 expect(await f.publicRead.readPartnerPublic(profile.slug)).toEqual(before);
 changed=await f.service.submitApplication(f.owner,changed.id,changed.version,key());changed=await f.service.startReview(f.admin,changed.id,changed.version,'بررسی',key());changed=await f.service.markReadyForEli(f.admin,changed.id,changed.version,'کامل',key());await f.service.decideApplicationByEli(f.eli,changed.id,changed.version,'APPROVE','تغییر مصوب',key());
 expect(await f.publicRead.readPartnerPublic(profile.slug)).toEqual(before);
 const current=await db.partnerProfile.findUniqueOrThrow({where:{id:f.profile.id},include:{revisions:{orderBy:{version:'desc'},take:1}}});
 await expect(f.publication.publishProfile(f.admin,current.id,f.profile.revisions[0].id,current.version,key())).rejects.toThrow('STALE_APPROVAL');
 await f.publication.publishProfile(f.admin,current.id,current.revisions[0].id,current.version,key());expect(await f.publicRead.readPartnerPublic(profile.slug)).toMatchObject({businessName:'نام جدید'});
});

test('Eli alone approves the exact staged target; generic publish cannot create a substitute revision',async()=>{
 const f=await approved(),profile=await publishProfile(f),p=await product(f);
 const prepared=await f.publication.prepareListing(f.admin,f.profile.id,p.target,0,key());
 expect(prepared.target.revisionId).not.toBe(p.target.revisionId);
 expect((await db.product.findUniqueOrThrow({where:{id:p.p.id}})).publishedRevisionId).toBeNull();
 await expect(f.publication.prepareListing(f.owner,f.profile.id,p.target,prepared.version,key())).rejects.toThrow('FORBIDDEN');
 await expect(f.publication.approveListingByEli(f.admin,prepared.id,prepared.currentRevisionId,prepared.version,'تصویب',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await db.roleAssignment.create({data:{userId:f.other.userId,role:'Super Admin'}});
 await expect(f.publication.approveListingByEli(f.other,prepared.id,prepared.currentRevisionId,prepared.version,'تصویب سوپرادمین',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 await expect(new PartnerPublication(db).approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'تصویب',key())).rejects.toThrow('ELI_APPROVAL_REQUIRED');
 const accepted=await f.publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'نسخه مشاهده و تأیید شد',key());
 const current=await db.product.findUniqueOrThrow({where:{id:p.p.id}}),versions=await db.productRevision.count({where:{productId:p.p.id}});
 await expect(p.products.move(p.actor,current.id,current.version,'Published')).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');
 expect(await db.productRevision.count({where:{productId:p.p.id}})).toBe(versions);
 const publishKey=key(),published=await f.publication.publishApprovedListing(f.admin,accepted.id,accepted.version,publishKey);
 expect(await f.publication.publishApprovedListing(f.admin,accepted.id,accepted.version,publishKey)).toEqual(published);
 expect((await db.product.findUniqueOrThrow({where:{id:p.p.id}})).publishedRevisionId).toBe(prepared.target.revisionId);
 const list=await f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP');expect(list.total).toBe(1);expect(list.items[0]).toMatchObject({title:'سفال مصوب',target:prepared.target});
 expect(await f.publicRead.canSellPartnerListing(p.p.id,prepared.target.revisionId)).toBe(false);
 expect(await db.productEditorial.count({where:{productId:p.p.id}})).toBe(0);
});

test('a changed price/media/source version or different supplier needs fresh approval; one target has one listing',async()=>{
 const f=await approved();await publishProfile(f);const p=await product(f);
 const prepared=await f.publication.prepareListing(f.admin,f.profile.id,p.target,0,key());const accepted=await f.publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'مصوب',key());
 const current=await p.products.get(p.actor,p.p.id);
 await p.products.edit(p.actor,current.id,current.version,{categoryId:current.categoryId,slug:current.slug,title:current.title,body:current.body,specifications:[],priceMinor:'20000',currency:'IRR',souvenir:current.souvenir});
 await expect(f.publication.publishApprovedListing(f.admin,accepted.id,accepted.version,key())).rejects.toThrow('TARGET_CHANGED');
 let revised=await p.products.get(p.actor,p.p.id);for(const next of ['Internal Review','Approved'] as const)revised=await p.products.move(p.actor,revised.id,revised.version,next);
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:revised.id,version:revised.version}}});
 const next=await f.publication.prepareListing(f.admin,f.profile.id,{...p.target,revisionId:revision.id},accepted.version,key());expect(next.id).toBe(prepared.id);
 await expect(f.publication.publishApprovedListing(f.admin,next.id,next.version,key())).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');
 const other=await approved();await publishProfile(other);
 const targetRow=await db.product.findUniqueOrThrow({where:{id:p.p.id}}),targetRev=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.p.id,version:targetRow.version}}});
 const reassigned=await other.publication.prepareListing(other.admin,other.profile.id,{...p.target,revisionId:targetRev.id},next.version,key());expect(reassigned.id).toBe(next.id);
 await expect(other.publication.approveListingByEli(other.eli,reassigned.id,next.currentRevisionId,reassigned.version,'تأیید قدیمی',key())).rejects.toThrow('STALE_APPROVAL');
 expect(await db.$queryRaw`SELECT count(*)::int AS count FROM "PartnerListing" WHERE "productId"=${p.p.id}`).toEqual([{count:1}]);
});

test('revoked/expired approvals and suspended/deleted partners cannot publish; concurrent approvals have one winner',async()=>{
 const f=await approved();await publishProfile(f);const p=await product(f),prepared=await f.publication.prepareListing(f.admin,f.profile.id,p.target,0,key());
 const decisions=await Promise.allSettled([f.publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'اول',key()),f.publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'دوم',key())]);
 expect(decisions.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 const accepted=(decisions.find(x=>x.status==='fulfilled') as PromiseFulfilledResult<typeof prepared>).value;
 const revoked=await f.publication.revokeListingApproval(f.admin,accepted.id,accepted.version,'نیاز به بررسی دوباره',key());
 await expect(f.publication.publishApprovedListing(f.admin,revoked.id,revoked.version,key())).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');
 const g=await approved(),profile=await publishProfile(g),q=await product(g),candidate=await g.publication.prepareListing(g.admin,g.profile.id,q.target,0,key());
 const before=new Date('2026-10-25T00:00:00Z'),deadline=new Date('2026-10-26T00:00:00Z');
 const clocked=new PartnerPublication(db,{eliUserId:g.eli.userId,clock:()=>before});
 const expiring=await clocked.approveListingByEli(g.eli,candidate.id,candidate.currentRevisionId,candidate.version,'مهلت مشخص الی',key(),deadline);
 await expect(new PartnerPublication(db,{eliUserId:g.eli.userId,clock:()=>new Date('2026-10-27T00:00:00Z')}).publishApprovedListing(g.admin,expiring.id,expiring.version,key())).rejects.toThrow('APPROVAL_EXPIRED');
 const actual=await db.partnerProfile.findUniqueOrThrow({where:{id:g.profile.id}});await g.publication.suspendPartner(g.admin,g.profile.id,actual.version,'تعلیق',key());
 expect(await g.publicRead.readPartnerPublic(profile.slug)).toBeNull();await expect(clocked.publishApprovedListing(g.admin,expiring.id,expiring.version,key())).rejects.toThrow('PARTNER_UNAVAILABLE');
});

test('real tour/stay revision FKs preserve existing readers and the original source revision; articles and mixed targets are refused',async()=>{
 const base:Record<string,unknown>={...partnerGoodsInput};delete base.goods;
 const f=await approved({...base,kind:'SERVICE',channels:['TOURS','STAYS'],service:{title:'خدمات',location:'یزد',description:'معرفی',licenseInformation:'بررسی',inquiryContact:'private@example.test',capacityInformation:'استعلام'}}),profile=await publishProfile(f),s=await servicePublicFixture(db);
 for(const target of [{kind:'STAY' as const,id:s.stay.id,revisionId:(await db.accommodationRevision.findUniqueOrThrow({where:{accommodationId_version:{accommodationId:s.stay.id,version:s.stay.version}}})).id},{kind:'TOUR' as const,id:s.tour.id,revisionId:(await db.contentRevision.findUniqueOrThrow({where:{contentId_version:{contentId:s.tour.id,version:s.tour.version}}})).id}]){
  const prepared=await f.publication.prepareListing(f.admin,f.profile.id,target,0,key()),a=await f.publication.approveListingByEli(f.eli,prepared.id,prepared.currentRevisionId,prepared.version,'نسخه خدمت مصوب',key());await f.publication.publishApprovedListing(f.admin,a.id,a.version,key());
  expect((await f.publicRead.readPartnerListings(profile.slug,target.kind==='STAY'?'STAYS':'TOURS')).total).toBe(1);
 }
 expect(await readPublishedStay(s.stay.slug,db)).toMatchObject({id:s.stay.id});
 const article=await db.content.create({data:{kind:'articles',locale:'fa',slug:'article-'+key(),title:'مقاله',body:'محتوا',createdById:f.admin.userId}}),r=await db.contentRevision.create({data:{contentId:article.id,version:1,state:'Draft',title:'مقاله',body:'محتوا',authorId:f.admin.userId}});
 await expect(f.publication.prepareListing(f.admin,f.profile.id,{kind:'TOUR',id:article.id,revisionId:r.id},0,key())).rejects.toThrow('INVALID_TARGET');
 await expect(f.publication.prepareListing(f.admin,f.profile.id,{kind:'STAY',id:s.stay.id,revisionId:r.id},0,key())).rejects.toThrow('INVALID_TARGET');
 await expect(db.$executeRaw`INSERT INTO "PartnerListing" (id,kind,"productId","contentId",version,"updatedAt") VALUES (${key()},'PRODUCT','missing',${article.id},1,CURRENT_TIMESTAMP)`).rejects.toThrow();
});

test('a prepared replacement keeps the old public snapshot until exact reapproval and publication; limits apply before pagination',async()=>{
 const f=await approved(),profile=await publishProfile(f),p=await product(f);
 let l=await f.publication.prepareListing(f.admin,f.profile.id,p.target,0,key());l=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'مصوب',key());l=await f.publication.publishApprovedListing(f.admin,l.id,l.version,key());
 const before=await f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP'),current=await p.products.get(p.actor,p.p.id);
 let next=await p.products.edit(p.actor,current.id,current.version,{categoryId:current.categoryId,slug:current.slug,title:'عنوان تازه',body:current.body,specifications:[],priceMinor:'20000',currency:'IRR',souvenir:current.souvenir});
 for(const state of ['Internal Review','Approved'] as const)next=await p.products.move(p.actor,next.id,next.version,state);
 const r=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:next.id,version:next.version}}});
 let replacement=await f.publication.prepareListing(f.admin,f.profile.id,{...p.target,revisionId:r.id},l.version,key());
 expect(await f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP')).toEqual(before);
 replacement=await f.publication.approveListingByEli(f.eli,replacement.id,replacement.currentRevisionId,replacement.version,'عنوان تازه مصوب',key());
 await f.publication.publishApprovedListing(f.admin,replacement.id,replacement.version,key());
 expect((await f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP')).items[0].title).toBe('عنوان تازه');
 expect(await f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP',{page:2,limit:1})).toMatchObject({items:[],total:1});
 await expect(f.publicRead.readPartnerListings(profile.slug,'SOUVENIR_SHOP',{limit:101})).rejects.toThrow();
});

test('a media change invalidates the staged version rather than silently inheriting approval',async()=>{
 const f=await approved({...partnerGoodsInput,channels:['JEWELI']});await publishProfile(f);
 const media=await db.mediaAsset.upsert({where:{storageKey:'catalog/jeweli-alt-sample'},create:{storageKey:'catalog/jeweli-alt-sample',mimeType:'image/svg+xml',alt:'Test only',visibility:'public'},update:{}});
 const products=new ProductManagementService(new PrismaProductRepository(db),'IRR'),actor={id:f.admin.userId,roles:['Admin']},k='media-'+key();
 let p=await products.create(actor,{storefront:'JEWELI',categoryId:'jeweli-rings',sku:k,slug:k,title:'حلقه',body:'نمونه',priceMinor:'100',currency:'IRR',specifications:[]});for(const state of ['Internal Review','Approved'] as const)p=await products.move(actor,p.id,p.version,state);
 const source=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}});
 let l=await f.publication.prepareListing(f.admin,f.profile.id,{kind:'PRODUCT',id:p.id,revisionId:source.id},0,key());l=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'مصوب',key());
 const head=await products.get(actor,p.id);await products.edit(actor,p.id,head.version,{categoryId:head.categoryId,slug:head.slug,title:head.title,body:head.body,priceMinor:'100',currency:'IRR',specifications:[],mediaId:media.id});
 await expect(f.publication.publishApprovedListing(f.admin,l.id,l.version,key())).rejects.toThrow('TARGET_CHANGED');
});

test('generic tour and stay publishers cannot replace a managed revision; immutable candidate/source rows cannot be changed',async()=>{
 const base:Record<string,unknown>={...partnerGoodsInput};delete base.goods;
 const f=await approved({...base,kind:'SERVICE',channels:['TOURS','STAYS'],service:{title:'خدمت',location:'یزد',description:'خدمت',licenseInformation:'بررسی',inquiryContact:'private@example.test',capacityInformation:'استعلام'}});await publishProfile(f);const s=await servicePublicFixture(db);
 for(const kind of ['STAY','TOUR'] as const){
  const id=kind==='STAY'?s.stay.id:s.tour.id;
  const r=kind==='STAY'?await db.accommodationRevision.findFirstOrThrow({where:{accommodationId:id},orderBy:{version:'desc'}}):await db.contentRevision.findFirstOrThrow({where:{contentId:id},orderBy:{version:'desc'}});
  const l=await f.publication.prepareListing(f.admin,f.profile.id,{kind,id,revisionId:r.id},0,key());
  if(kind==='STAY'){const head=await s.stays.get(s.actor,id);await expect(s.stays.move(s.actor,id,head.version,'Published')).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');await expect(db.$executeRaw`UPDATE "AccommodationRevision" SET definition='{}'::jsonb WHERE id=${l.target.revisionId}`).rejects.toThrow('immutable');}
  else{const head=await db.content.findUniqueOrThrow({where:{id}});await expect(s.tours.move(s.actor,id,head.version,'Published')).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');await expect(db.$executeRaw`UPDATE "ContentRevision" SET body='forged' WHERE id=${r.id}`).rejects.toThrow('immutable');}
 }
});

test('publication preserves historical order/item bytes and source revisions without inventing an old supplier',async()=>{
 // Persistence fixture only: this proves history preservation, not real payment/delivery.
 const f=await approved({...partnerGoodsInput,channels:['TRAVEL_SHOP']});await publishProfile(f);const legacy=await ratingSchemaFixture(db),order=await legacy.order();
 const receipt=()=>db.$queryRaw<{row:string}[]>`SELECT to_jsonb(o)::text AS row FROM "PhysicalOrder" o WHERE id=${order.id}`;
 const items=()=>db.$queryRaw<{row:string}[]>`SELECT to_jsonb(i)::text AS row FROM "PhysicalOrderItem" i WHERE "orderId"=${order.id}`;
 const beforeReceipt=await receipt(),beforeItems=await items(),products=new ProductManagementService(new PrismaProductRepository(db),'IRR'),actor={id:f.admin.userId,roles:['Admin']};
 let p=await products.edit(actor,legacy.product.id,legacy.product.version,{categoryId:legacy.product.categoryId,slug:legacy.product.slug,title:'عنوان محصول',body:'محتوا',priceMinor:'100',currency:'IRR',specifications:[]});for(const state of ['Internal Review','Approved'] as const)p=await products.move(actor,p.id,p.version,state);
 const source=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}}),sourceBefore=JSON.stringify(source);
 let l=await f.publication.prepareListing(f.admin,f.profile.id,{kind:'PRODUCT',id:p.id,revisionId:source.id},0,key());l=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'انتساب تازه',key());await f.publication.publishApprovedListing(f.admin,l.id,l.version,key());
 expect(await receipt()).toEqual(beforeReceipt);expect(await items()).toEqual(beforeItems);expect(JSON.stringify(await db.productRevision.findUniqueOrThrow({where:{id:source.id}}))).toBe(sourceBefore);
 await expect(db.$executeRaw`UPDATE "ProductRevision" SET definition='{}'::jsonb WHERE id=${source.id}`).rejects.toThrow('immutable');
});

test('suspension retries replay once and deleted owners cannot publish or remain publicly visible',async()=>{
 const f=await approved(),profile=await publishProfile(f),request=key(),s=await f.publication.suspendPartner(f.admin,f.profile.id,profile.version,'تعلیق',request);
 expect(await f.publication.suspendPartner(f.admin,f.profile.id,profile.version,'تعلیق',request)).toEqual(s);
 const g=await approved(),published=await publishProfile(g),p=await product(g),l=await g.publication.prepareListing(g.admin,g.profile.id,p.target,0,key());
 await db.user.update({where:{id:g.owner.userId},data:{deletedAt:new Date()}});
 await expect(g.publication.approveListingByEli(g.eli,l.id,l.currentRevisionId,l.version,'مصوب',key())).rejects.toThrow('PARTNER_UNAVAILABLE');expect(await g.publicRead.readPartnerPublic(published.slug)).toBeNull();
});

test('publication private reasons export only to their owner and redact on deletion without mutating target history',async()=>{
 const f=await approved();await publishProfile(f);const p=await product(f),secret='private-note-'+key();
 let l=await f.publication.prepareListing(f.admin,f.profile.id,p.target,0,key());l=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,secret,key());await f.publication.revokeListingApproval(f.admin,l.id,l.version,secret,key());
 const exp=await requestData(f.owner.userId,'EXPORT');await processDataRequest(exp.id);const exported=(await db.dataRequest.findUniqueOrThrow({where:{id:exp.id}})).result;
 expect(JSON.stringify(exported)).toContain(secret);
 const before=await db.productRevision.findUniqueOrThrow({where:{id:l.target.revisionId}});
 const deletion=await requestData(f.owner.userId,'DELETE');await processDataRequest(deletion.id);
 const [approval]=await db.$queryRaw<{reason:string}[]>`SELECT reason FROM "PartnerListingApproval" WHERE "revisionId"=${l.currentRevisionId}`;expect(approval.reason).toBe('[redacted]');
 expect(await db.$queryRaw`SELECT reason FROM "PartnerPublicationEvent" WHERE "listingId"=${l.id} AND reason IS NOT NULL`).toEqual([]);
 expect(await db.productRevision.findUniqueOrThrow({where:{id:l.target.revisionId}})).toEqual(before);
});

test('failed target publication rolls back the listing pointer and can retry the same key after the real conflict is resolved',async()=>{
 const f=await approved();await publishProfile(f);const old=await product(f);
 let first=await old.products.move(old.actor,old.p.id,old.p.version,'Published');
 first=await old.products.edit(old.actor,first.id,first.version,{categoryId:first.categoryId,slug:'renamed-'+key(),title:first.title,body:first.body,currency:'IRR',priceMinor:'10000',specifications:[],souvenir:first.souvenir});
 const replacement=await product(f,old.p.slug);let l=await f.publication.prepareListing(f.admin,f.profile.id,replacement.target,0,key());l=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'مصوب',key());
 const request=key();await expect(f.publication.publishApprovedListing(f.admin,l.id,l.version,request)).rejects.toThrow();
 expect(await db.$queryRaw`SELECT "publishedRevisionId",state,version FROM "PartnerListing" WHERE id=${l.id}`).toEqual([{publishedRevisionId:null,state:'APPROVED',version:l.version}]);
 expect((await db.product.findUniqueOrThrow({where:{id:replacement.p.id}})).publishedRevisionId).toBeNull();
 expect(await db.$queryRaw`SELECT id FROM "PartnerPublicationCommand" WHERE "actorId"=${f.admin.userId} AND "requestKey"=${request}`).toEqual([]);
 await old.products.move(old.actor,first.id,first.version,'Archived');
 expect((await f.publication.publishApprovedListing(f.admin,l.id,l.version,request)).target).toEqual(l.target);
});

test('an identical approval retry reports the original decision after expiry without enabling expired publication or public visibility',async()=>{
 const f=await approved(),profile=await publishProfile(f),p=await product(f);
 // The target's SQL guard uses the real database clock; a fixed calendar date
 // expires independently of the injected application clock as the suite ages.
 const [databaseClock]=await db.$queryRaw<{now:Date}[]>`SELECT CURRENT_TIMESTAMP AS now`;
 let now=databaseClock.now;const deadline=new Date(+now+86_400_000);
 const service=new PartnerPublication(db,{eliUserId:f.eli.userId,clock:()=>now}),candidate=await service.prepareListing(f.admin,f.profile.id,p.target,0,key()),request=key();
 const accepted=await service.approveListingByEli(f.eli,candidate.id,candidate.currentRevisionId,candidate.version,'مهلت صریح الی',request,deadline);
 await service.publishApprovedListing(f.admin,accepted.id,accepted.version,key());
 expect((await new PublishedPartners(db,()=>now).readPartnerListings(profile.slug,'SOUVENIR_SHOP')).total).toBe(1);
 now=new Date(+deadline+86_400_000);
 expect(await service.approveListingByEli(f.eli,candidate.id,candidate.currentRevisionId,candidate.version,'مهلت صریح الی',request,deadline)).toEqual(accepted);
 expect((await new PublishedPartners(db,()=>now).readPartnerListings(profile.slug,'SOUVENIR_SHOP')).total).toBe(0);
});
