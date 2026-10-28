import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {partnerFixture,partnerGoodsInput} from './partner-fixture';
import {PartnerPublication} from '../../src/modules/partners/infrastructure/publication';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {publishedProduct,publishedProducts,publishedProductMediaKey} from '../../src/modules/products/infrastructure/published';
import {readCatalogPage} from '../../src/modules/products/infrastructure/catalog-page';
import {availabilities} from '../../src/modules/commerce/infrastructure/eligibility';
import {PrismaCommerceRepository} from '../../src/modules/commerce/infrastructure/repository';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {PostgresPublicSearchProvider} from '../../src/modules/search/infrastructure/postgres-search';
import {parseSearchQuery} from '../../src/modules/search/search';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {requestData,processDataRequest} from '../../src/modules/privacy/service';
import {servicePublicFixture} from './service-public-fixture';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {readPublishedStay,readPublishedStays,publishedStaySitemapEntries} from '../../src/modules/accommodations/infrastructure/published';
import {parseStayQuery} from '../../src/modules/accommodations/domain/validation';
import {ComparisonReader} from '../../src/modules/products/application/comparison';
import {readNarrativeLinks} from '../../src/modules/narrative/infrastructure/published';
import {readRelatedCityContent} from '../../src/modules/destinations/infrastructure/related';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {Prisma} from '@prisma/client';
import {ServiceReviewRepository} from '../../src/modules/ratings/infrastructure/service-repository';
import {resolveStayLinks} from '../../src/modules/accommodations/infrastructure/references';
import {bumpPublicReadVersion} from '../../src/modules/operations/public-read-version';

const key=()=>crypto.randomUUID();afterAll(()=>db.$disconnect());
async function fixture(){
 const f=await partnerFixture({...partnerGoodsInput,channels:['TRAVEL_SHOP']});let a=f.application;
 a=await f.service.submitApplication(f.owner,a.id,a.version,key());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',key());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',key());a=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{orderBy:{version:'desc'},take:1}}});
 const publication=new PartnerPublication(db,{eliUserId:f.eli.userId});await publication.publishProfile(f.admin,profile.id,profile.revisions[0].id,profile.version,key());
 const slug='visibility-'+key(),category=await db.productCategory.create({data:{id:slug,storefront:'TRAVEL_SHOP',slug,name:'تجهیزات'}}),actor={id:f.admin.userId,roles:['Admin']};
 // Direct fixture creation must mirror the real category writer's epoch bump.
 await db.$transaction(tx=>bumpPublicReadVersion(tx,'taxonomy:fa:TRAVEL_SHOP'));
 const products=new ProductManagementService(new PrismaProductRepository(db),'IRR');
 let p=await products.create(actor,{storefront:'TRAVEL_SHOP',categoryId:category.id,sku:slug,slug,title:slug,body:'Public approved body',currency:'IRR',priceMinor:'100',specifications:[]});
 for(const next of ['Internal Review','Approved','Published'] as const)p=await products.move(actor,p.id,p.version,next);
 const cart=new PrismaCommerceRepository(db);await cart.adjustStock(actor.id,p.id,0,3,'موجودی آزمون');
 const page=()=>readCatalogPage('TRAVEL_SHOP',{query:{category:category.slug,invalid:false},pagination:{size:24,page:1,invalid:false}},db);
 const search=()=>new PostgresPublicSearchProvider(db).search(parseSearchQuery({q:slug}));
 await db.$executeRaw`INSERT INTO "PublicSearchState" (id,"initializedAt") VALUES ('public-fa',CURRENT_TIMESTAMP) ON CONFLICT(id) DO NOTHING`;
 const map=async(expiresAt:Date|null=null)=>{const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}});const l=await publication.prepareListing(f.admin,profile.id,{kind:'PRODUCT',id:p.id,revisionId:revision.id},0,key());const approved=await publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'نسخه بررسی شد',key(),expiresAt);return publication.publishApprovedListing(f.admin,l.id,approved.version,key());};
 const suspend=async()=>publication.suspendPartner(f.admin,profile.id,(await db.partnerProfile.findUniqueOrThrow({where:{id:profile.id}})).version,'تعلیق همکاری',key());
 return {...f,profile,publication,p,products,actor,cart,page,search,map,suspend};
}
test('suspension removes mapped goods from warm catalog/detail/search immediately, before count and paging',async()=>{
 const f=await fixture();await f.map();expect((await f.page()).total).toBe(1);expect((await f.search()).total).toBe(1);expect(await publishedProduct('TRAVEL_SHOP',f.p.slug)).not.toBeNull();
 await f.suspend();
 expect.soft((await f.page()).total).toBe(0);expect.soft((await f.page()).items).toEqual([]);
 expect.soft(await publishedProduct('TRAVEL_SHOP',f.p.slug)).toBeNull();expect.soft(await publishedProducts('TRAVEL_SHOP',{category:f.p.categorySlug,invalid:false})).toEqual([]);
 expect.soft((await f.search()).total).toBe(0);
 expect.soft(await db.$queryRaw`SELECT "sourceId" FROM "PublicSearchDocument" WHERE "sourceType"='product' AND "sourceId"=${f.p.id}`).toEqual([]);
});
test('mapping blocks previously reviewed legacy checkout and new cart additions until protected workflow exists',async()=>{
 const f=await fixture(),buyer=await db.user.create({data:{id:key(),name:'خریدار',email:key()+'@example.test'}}),repo=new PhysicalCheckoutRepository(db,localCommercePolicy({taxBasisPoints:'0',shippingMinor:'0'}));
 await f.cart.add(buyer.id,f.p.id,1);const review=await repo.review(buyer.id);await f.map();
 expect.soft((await availabilities(db,[f.p.id])).get(f.p.id)?.canAdd).toBe(false);
 await expect.soft(f.cart.add(buyer.id,f.p.id,1)).rejects.toThrow('NOT_SELLABLE');
 await expect.soft(repo.confirm(buyer.id,{cartVersion:review.cartVersion,quoteDigest:review.digest,idempotencyKey:key(),shipping:{recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'}})).rejects.toThrow('NOT_SELLABLE');
 expect.soft(await db.physicalOrder.count({where:{userId:buyer.id}})).toBe(0);
});
test('production does not sell unmapped legacy goods even when they are not sample-only',async()=>{
 const f=await fixture();expect((await availabilities(db,[f.p.id])).get(f.p.id)?.canAdd).toBe(true);
 vi.stubEnv('NODE_ENV','production');try{expect((await availabilities(db,[f.p.id])).get(f.p.id)?.canAdd).toBe(false);}finally{vi.unstubAllEnvs();}
});
test('supplier deletion hides catalog but preserves the original buyer paid receipt without invented attribution',async()=>{
 const f=await fixture(),buyer=await db.user.create({data:{id:key(),name:'خریدار',email:key()+'@example.test'}}),repo=new PhysicalCheckoutRepository(db,localCommercePolicy({taxBasisPoints:'0',shippingMinor:'0'}));
 await f.cart.add(buyer.id,f.p.id,1);const r=await repo.review(buyer.id),order=await repo.confirm(buyer.id,{cartVersion:r.cartVersion,quoteDigest:r.digest,idempotencyKey:key(),shipping:{recipient:'خریدار آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'}});
 const provider=new LocalPaymentProvider('partner-local-only-payment-secret-32-characters'),e=await provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await repo.settle(provider,e.body,e.signature);
 const before=await repo.read(buyer.id,order.id);await f.map();const deletion=await requestData(f.owner.userId,'DELETE');await processDataRequest(deletion.id);
 expect.soft((await f.page()).total).toBe(0);expect.soft((await f.search()).total).toBe(0);expect(await repo.read(buyer.id,order.id)).toEqual(before);expect(before.status).toBe('PAID');expect(JSON.stringify(before)).not.toContain(f.profile.id);
});
test('comparison excludes suspended goods both as selected products and as candidates',async()=>{
 const f=await fixture();await f.map();const reader=new ComparisonReader(db);expect((await reader.read([f.p.id])).items).toHaveLength(1);await f.suspend();
 expect.soft((await reader.read([f.p.id])).status).toBe('invalid');expect.soft((await reader.read([])).candidates.some(p=>p.id===f.p.id)).toBe(false);
});
test('public narrative links do not keep supplier products after suspension',async()=>{
 const f=await fixture();await f.map();expect(await readNarrativeLinks([{kind:'product',id:f.p.id}])).toHaveLength(1);await f.suspend();expect(await readNarrativeLinks([{kind:'product',id:f.p.id}])).toEqual([]);
});
test('destination related cards and counts obey live supplier visibility',async()=>{
 const f=await fixture(),city='city-'+key(),country='country-'+key(),geo=new GeographyService(db);
 await geo.save({id:f.admin.userId},{id:country,slug:country,kind:'COUNTRY',countryId:country,name:'کشور آزمون',sourceReference:'QA only',expectedVersion:0});await geo.save({id:f.admin.userId},{id:city,slug:city,kind:'CITY',countryId:country,parentId:country,name:'شهر آزمون',sourceReference:'QA only',expectedVersion:0});
 // The place link points at a real immutable product snapshot; this fixture uses
 // a souvenir target so the existing city recommendation channel applies.
 const category=await db.productCategory.create({data:{id:key(),storefront:'SOUVENIR_SHOP',slug:'souvenir-'+key(),name:'محلی'}});
 let p=await f.products.create(f.actor,{storefront:'SOUVENIR_SHOP',categoryId:category.id,sku:'city-'+key(),slug:'city-'+key(),title:'سوغات شهر',body:'معرفی',currency:'IRR',priceMinor:'100',specifications:[],souvenir:{destinationSlug:'yazd',destinationName:'یزد',maker:'کارگاه',originStory:'روایت',productionMethod:'دست‌ساز',kind:'HANDCRAFT',authenticityStatus:'UNVERIFIED',destinationPlaceIds:[city]}});
 for(const next of ['Internal Review','Approved','Published'] as const)p=await f.products.move(f.actor,p.id,p.version,next);
 const partner=await partnerFixture();let a=partner.application;a=await partner.service.submitApplication(partner.owner,a.id,a.version,key());a=await partner.service.startReview(partner.admin,a.id,a.version,'بررسی',key());a=await partner.service.markReadyForEli(partner.admin,a.id,a.version,'کامل',key());a=await partner.service.decideApplicationByEli(partner.eli,a.id,a.version,'APPROVE','مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{take:1,orderBy:{version:'desc'}}}}),pub=new PartnerPublication(db,{eliUserId:partner.eli.userId});await pub.publishProfile(partner.admin,profile.id,profile.revisions[0].id,profile.version,key());const r=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}}),l=await pub.prepareListing(partner.admin,profile.id,{kind:'PRODUCT',id:p.id,revisionId:r.id},0,key()),approved=await pub.approveListingByEli(partner.eli,l.id,l.currentRevisionId,l.version,'مصوب',key());await pub.publishApprovedListing(partner.admin,l.id,approved.version,key());
 expect((await readRelatedCityContent(city,{},db)).souvenirs.total).toBe(1);await pub.suspendPartner(partner.admin,profile.id,(await db.partnerProfile.findUniqueOrThrow({where:{id:profile.id}})).version,'تعلیق',key());const result=await readRelatedCityContent(city,{},db);expect.soft(result.souvenirs.total).toBe(0);expect.soft(result.souvenirs.items).toEqual([]);
});
test('partner public epoch changes atomically and failed projection refresh rolls suspension back',async()=>{
 const f=await fixture();await f.map();
 const epoch=()=>db.$queryRaw<{version:string}[]>`SELECT version::text AS version FROM "PublicReadVersion" WHERE source='partners:fa'`;
 const before=await epoch();expect.soft(before).toHaveLength(1);
 const name='partner_test_'+key().replaceAll('-','');
 await db.$executeRawUnsafe(`CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF OLD."sourceId"='${f.p.id}' THEN RAISE EXCEPTION 'TEST_SEARCH_REFRESH_FAILURE'; END IF; RETURN OLD; END; $$`);
 await db.$executeRaw(Prisma.sql`CREATE TRIGGER ${Prisma.raw(name)} BEFORE DELETE ON "PublicSearchDocument" FOR EACH ROW EXECUTE FUNCTION ${Prisma.raw(name)}()`);
 try{await expect(f.suspend()).rejects.toThrow('TEST_SEARCH_REFRESH_FAILURE');expect((await db.partnerProfile.findUniqueOrThrow({where:{id:f.profile.id}})).state).toBe('PUBLISHED');expect(await epoch()).toEqual(before);expect((await f.search()).total).toBe(1);}finally{await db.$executeRaw(Prisma.sql`DROP TRIGGER ${Prisma.raw(name)} ON "PublicSearchDocument"`);await db.$executeRaw(Prisma.sql`DROP FUNCTION ${Prisma.raw(name)}()`);}
 await f.suspend();const after=await epoch();expect.soft(after).toHaveLength(1);if(before[0]&&after[0])expect(BigInt(after[0].version)).toBeGreaterThan(BigInt(before[0].version));
});
test('draft price/category edits retain the exact approved public snapshot and generic publication cannot replace it',async()=>{
 const f=await fixture();await f.map();const before=await publishedProduct('TRAVEL_SHOP',f.p.slug),current=await f.products.get(f.actor,f.p.id),category=await db.productCategory.create({data:{id:key(),storefront:'TRAVEL_SHOP',slug:'changed-'+key(),name:'دسته تازه'}});
 let draft=await f.products.edit(f.actor,current.id,current.version,{categoryId:category.id,slug:current.slug,title:'PRIVATE_DRAFT_TITLE',body:'PRIVATE_DRAFT_BODY',currency:'IRR',priceMinor:'900',specifications:[]});
 expect(await publishedProduct('TRAVEL_SHOP',f.p.slug)).toEqual(before);expect((await f.page()).total).toBe(1);expect((await f.page()).items[0].priceMinor).toBe('100');expect(JSON.stringify(await f.search())).not.toContain('PRIVATE_DRAFT');
 for(const next of ['Internal Review','Approved'] as const)draft=await f.products.move(f.actor,draft.id,draft.version,next);
 await expect(f.products.move(f.actor,draft.id,draft.version,'Published')).rejects.toThrow('PARTNER_APPROVAL_REQUIRED');expect(await publishedProduct('TRAVEL_SHOP',f.p.slug)).toEqual(before);
});
test('live checks hide a stale indexed document even without a source refresh',async()=>{
 const f=await fixture();await f.map();await db.partnerProfile.update({where:{id:f.profile.id},data:{state:'SUSPENDED'}});
 expect(await db.$queryRaw`SELECT "sourceId" FROM "PublicSearchDocument" WHERE "sourceType"='product' AND "sourceId"=${f.p.id}`).toHaveLength(1);expect((await f.search()).total).toBe(0);expect((await f.page()).total).toBe(0);
});
test('suspension is filtered before the24-item catalog page, not after taking it',async()=>{
 const f=await fixture();await f.map();const row=await db.product.findUniqueOrThrow({where:{id:f.p.id},include:{publishedRevision:true}});
 for(let i=0;i<24;i++){const id='paged-'+key(),definition={...(row.publishedRevision!.definition as object),sku:id,slug:id};await db.product.create({data:{id,sku:id,slug:id,storefront:'TRAVEL_SHOP',categoryId:f.p.categoryId,title:'fixture',body:'fixture',createdById:f.actor.id,revisions:{create:{id:id+'-r',authorId:f.actor.id,version:1,state:'Published',definition}}}});await db.product.update({where:{id},data:{publishedRevisionId:id+'-r',publishedSlug:id,publishedAt:new Date('2025-01-01')}});}
 expect((await f.page()).total).toBe(25);await f.suspend();const result=await f.page();expect(result.total).toBe(24);expect(result.items).toHaveLength(24);expect(result.items.some(p=>p.id===f.p.id)).toBe(false);
});
test('approval expiry takes effect without a refresh or TTL, including direct media requests',async()=>{
 const f=await fixture(),asset=await db.mediaAsset.findFirstOrThrow({where:{storageKey:'catalog/travel-sample'}}),current=await f.products.get(f.actor,f.p.id);
 let p=await f.products.edit(f.actor,current.id,current.version,{categoryId:current.categoryId,slug:current.slug,title:current.title,body:current.body,currency:'IRR',priceMinor:'100',specifications:[],mediaId:asset.id});for(const next of ['Internal Review','Approved','Published'] as const)p=await f.products.move(f.actor,p.id,p.version,next);f.p=p;
 const revision=await db.productRevision.findUniqueOrThrow({where:{productId_version:{productId:p.id,version:p.version}}}),l=await f.publication.prepareListing(f.admin,f.profile.id,{kind:'PRODUCT',id:p.id,revisionId:revision.id},0,key()),deadline=new Date(Date.now()+5000),a=await f.publication.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'مهلت صریح آزمایشی',key(),deadline);await f.publication.publishApprovedListing(f.admin,l.id,a.version,key());
 expect(await publishedProductMediaKey(p.id)).toBe(asset.storageKey);expect((await f.page()).total).toBe(1);
 await vi.waitFor(async()=>{const [r]=await db.$queryRaw<{expired:boolean}[]>`SELECT CURRENT_TIMESTAMP>${deadline} AS expired`;expect(r.expired).toBe(true);},{timeout:10000,interval:100});
 expect.soft((await f.page()).total).toBe(0);expect.soft((await f.search()).total).toBe(0);expect.soft(await publishedProductMediaKey(p.id)).toBeNull();
});
test('stays and tours obey suspension on guessed detail, paged count, sitemap and content readers',async()=>{
 const base:Record<string,unknown>={...partnerGoodsInput};delete base.goods;
 const f=await partnerFixture({...base,kind:'SERVICE',channels:['TOURS','STAYS'],service:{title:'خدمات',location:'یزد',description:'معرفی',licenseInformation:'بررسی',inquiryContact:'private@example.test',capacityInformation:'استعلام'}});let a=f.application;
 a=await f.service.submitApplication(f.owner,a.id,a.version,key());a=await f.service.startReview(f.admin,a.id,a.version,'بررسی',key());a=await f.service.markReadyForEli(f.admin,a.id,a.version,'کامل',key());a=await f.service.decideApplicationByEli(f.eli,a.id,a.version,'APPROVE','مصوب',key());
 const profile=await db.partnerProfile.findUniqueOrThrow({where:{id:a.partnerId},include:{revisions:{orderBy:{version:'desc'},take:1}}}),pub=new PartnerPublication(db,{eliUserId:f.eli.userId});await pub.publishProfile(f.admin,profile.id,profile.revisions[0].id,profile.version,key());const s=await servicePublicFixture(db);
 for(const target of [{kind:'STAY' as const,id:s.stay.id,revisionId:(await db.accommodationRevision.findUniqueOrThrow({where:{accommodationId_version:{accommodationId:s.stay.id,version:s.stay.version}}})).id},{kind:'TOUR' as const,id:s.tour.id,revisionId:(await db.contentRevision.findUniqueOrThrow({where:{contentId_version:{contentId:s.tour.id,version:s.tour.version}}})).id}]){const l=await pub.prepareListing(f.admin,profile.id,target,0,key()),approved=await pub.approveListingByEli(f.eli,l.id,l.currentRevisionId,l.version,'مصوب',key());await pub.publishApprovedListing(f.admin,l.id,approved.version,key());}
 const query=parseStayQuery({q:s.stay.slug}),reviews=new ServiceReviewRepository(db);
 const before=await readPublishedStays(parseStayQuery({}),db);expect(before.items.some(p=>p.id===s.stay.id)).toBe(true);expect(await readPublishedStay(s.stay.slug,db)).not.toBeNull();
 await pub.suspendPartner(f.admin,profile.id,(await db.partnerProfile.findUniqueOrThrow({where:{id:profile.id}})).version,'تعلیق',key());
 expect.soft(await readPublishedStay(s.stay.slug,db)).toBeNull();expect.soft((await readPublishedStays(parseStayQuery({}),db)).total).toBe(before.total-1);expect.soft((await publishedStaySitemapEntries(db)).some(p=>p.publishedSlug===s.stay.slug)).toBe(false);expect.soft((await new PrismaContentRepository(db).published('fa')).some(p=>p.id===s.tour.id)).toBe(false);expect((await readPublishedStays(query,db)).items).toEqual([]);
 expect.soft(await resolveStayLinks(db,[{kind:'tours',id:s.tour.id}])).toEqual([]);
 for(const target of [{kind:'STAY' as const,id:s.stay.id},{kind:'TOUR' as const,id:s.tour.id}]){expect.soft(await reviews.publicView(target)).toEqual({status:'unavailable'});await expect.soft(reviews.create(s.user.id,target,{score:5,body:'تجربه آزمون',expectedVersion:0})).rejects.toThrow('UNAVAILABLE');}
});
