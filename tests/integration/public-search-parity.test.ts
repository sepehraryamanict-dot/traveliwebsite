import {beforeAll,afterAll,test,expect} from 'vitest';
import {startTestDatabase} from './setup';
import {Prisma,PrismaClient} from '@prisma/client';
import {PostgresPublicSearchProvider,buildPublicSearchStatements} from '../../src/modules/search/infrastructure/postgres-search';
import {rebuildPublicSearch,syncPublicSearchSource} from '../../src/modules/search/infrastructure/search-projection';
import {LocalPublicSearchProvider} from '../../src/modules/search/local-provider';
import {parseSearchQuery,searchPublic} from '../../src/modules/search/search';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {NarrativeService} from '../../src/modules/narrative/application/service';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import {ProductManagementService} from '../../src/modules/products/application/service';
import {PrismaProductRepository} from '../../src/modules/products/infrastructure/repository';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {DestinationService} from '../../src/modules/destinations/application/service';
const key='lookup-'+crypto.randomUUID(),ids:string[]=[];let client:PrismaClient,cluster:Awaited<ReturnType<typeof startTestDatabase>>,indexed:PostgresPublicSearchProvider,legacy:LocalPublicSearchProvider;let adminId:string,galleryId:string,itemId:string,journeyId:string,experienceId:string;
beforeAll(async()=>{
 cluster=await startTestDatabase();client=new PrismaClient({datasources:{db:{url:cluster.url}}});indexed=new PostgresPublicSearchProvider(client);legacy=new LocalPublicSearchProvider(client);
 adminId=(await client.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;
 for(let i=0;i<16;i++){const id=key+'-'+String(i).padStart(2,'0');ids.push(id);await client.content.create({data:{id,kind:'news',locale:'fa',slug:id,title:'PRIVATE_DRAFT',body:'PRIVATE_DRAFT_BODY',state:'Draft',version:1,createdById:adminId,publishedTitle:key+' سفر '+i,publishedBody:'کیف‌سفر يَزد literal %_ and \\ path',publishedRevision:1,publishedAt:new Date(Date.UTC(2026,0,i+1))}});}
 const media=(await client.galleryItem.findUniqueOrThrow({where:{id:'public-sample'}})).mediaId;galleryId=key+'-gallery';itemId=key+'-Gallery-A';
 await client.gallery.create({data:{id:galleryId,title:'fixture',locale:'fa',entitlementCode:'gallery.public'}});
 await client.galleryItem.create({data:{id:itemId,galleryId,mediaId:media,title:key+' كِيف‌سفر',publicPreview:'يزد literal %_ and \\ path',protectedBody:'NEVER_PRIVATE_SEARCH'}});
 await client.galleryItem.create({data:{id:key+'-vip',galleryId:'vip',mediaId:media,title:key+' private VIP',publicPreview:'VIP_SHOULD_NOT_BE_INDEXED',protectedBody:'PRIVATE_ORIGINAL'}});
 const service=new NarrativeService(new PrismaNarrativeRepository(client)),actor={id:adminId,roles:['Admin']};
 let journey=await service.create(actor,{kind:'JOURNEY',locale:'fa',slug:key+'-journey',title:key+' روایت',body:'Public travel story',journeyIds:[],links:[]});
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)journey=await service.move(actor,journey.id,journey.version,next);journeyId=journey.id;
 let experience=await service.create(actor,{kind:'EXPERIENCE',locale:'fa',slug:key+'-experience',title:key+' تجربه',body:'Public experience',journeyIds:[journeyId],links:[]});
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await service.move(actor,experience.id,experience.version,next);experienceId=experience.id;
 const products=new ProductManagementService(new PrismaProductRepository(client),'IRR');
 for(const storefront of ['JEWELI','TRAVEL_SHOP','SOUVENIR_SHOP'] as const){
  const slug=key+'-'+storefront.toLowerCase().replaceAll('_','-'),categoryId=slug+'-cat';await client.productCategory.create({data:{id:categoryId,storefront,slug:categoryId,name:'Search fixture category'}});
  let product=await products.create(actor,{storefront,categoryId,sku:slug,slug,title:key+' کالا '+storefront,body:'کیف‌سفر يزد literal %_ and \\ path',specifications:[{key:'جنس',value:'پارچه'}],priceMinor:'100',currency:'IRR',...(storefront==='SOUVENIR_SHOP'?{souvenir:{destinationSlug:key+'-city',destinationName:'شهر آزمون',maker:'سازنده آزمون',originStory:'Public origin',productionMethod:'دست ساز',kind:'HANDCRAFT',authenticityStatus:'UNVERIFIED'}}:{})});
  for(const next of ['Internal Review','Approved','Published'] as const)product=await products.move(actor,product.id,product.version,next);
 }
 const geo=new GeographyService(client),country=key+'-country',city=key+'-city';
 await geo.save(actor,{id:country,slug:country,kind:'COUNTRY',countryId:country,name:'کشور آزمون',sourceReference:'QA only',expectedVersion:0});
 await geo.save(actor,{id:city,slug:city,kind:'CITY',countryId:country,parentId:country,name:'شهر آزمون',sourceReference:'QA only',expectedVersion:0});
 const destinations=new DestinationService(client);let destination=await destinations.create(actor,{slug:key+'-destination',title:key+' مقصد',kind:'CITY',primaryPlaceId:city,introduction:'Public intro',body:'Public location body',sourceDescription:'QA only',checkedDate:'2026-10-24',locationMode:'HIDDEN',sourceEvidence:'PRIVATE_LOCATION_EVIDENCE'});
 for(const next of ['Internal Review','Approved','Published'] as const)destination=await destinations.move(actor,destination.id,destination.version,next);
 await rebuildPublicSearch(client);
},60000);
afterAll(async()=>{await client?.$disconnect();await cluster?.stop();});
test('indexed results match current ranking, excerpts, normalization, literal wildcards, counts and pages',async()=>{
 const dates=await client.$queryRaw<{offset:number}[]>`SELECT extract(epoch FROM d."publishedAt"-c."publishedAt")::float8 AS offset FROM "PublicSearchDocument" d JOIN "Content" c ON c.id=d."sourceId" WHERE d."sourceType"='content' AND c.id=${ids[0]}`;
 expect(dates[0].offset).toBe(0);
 for(const params of [{q:key},{q:key,page:'2'},{q:key,page:'20'},{q:key,sort:'newest'},{q:key,type:'news'},{q:key+' کیف سفر'},{q:key+' يزد'},{q:key+' %_'},{q:key+' \\ path'},{q:key+' '+key}]){
  const query=parseSearchQuery(params);const before=await searchPublic(legacy,query),after=await searchPublic(indexed,query);expect(after).toEqual(before);expect(after.items.length).toBeLessThanOrEqual(12);
 }
 const all=await searchPublic(indexed,parseSearchQuery({q:key}));expect(all.total).toBe(23);expect(JSON.stringify(all)).not.toContain('PRIVATE');
 for(const type of ['jeweli','travel-shop','souvenirs','destinations'] as const)expect((await searchPublic(indexed,parseSearchQuery({q:key,type}))).total).toBe(1);
 const sql=buildPublicSearchStatements(parseSearchQuery({q:key}));const plan=await client.$queryRaw<{'QUERY PLAN':{Plan:{'Actual Rows':number}}[]}[]>(Prisma.sql`EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) ${sql.items}`);expect(plan[0]['QUERY PLAN'][0].Plan['Actual Rows']).toBe(12);
});
test('publication and draft changes update the projection in the same transaction',async()=>{
 const repo=new PrismaContentRepository(client),phrase='draft-'+crypto.randomUUID();
 let row=await repo.mutate(adminId,ids[0],1,{title:key+' '+phrase,body:'Draft only',state:'Draft'});
 expect((await searchPublic(indexed,parseSearchQuery({q:phrase}))).total).toBe(0);
 row=await repo.mutate(adminId,ids[0],row.version,{state:'Published'});
 expect((await searchPublic(indexed,parseSearchQuery({q:phrase}))).items.map(d=>d.id)).toEqual([ids[0]]);
 await repo.mutate(adminId,ids[0],row.version,{state:'Archived'});
 expect((await searchPublic(indexed,parseSearchQuery({q:phrase}))).total).toBe(0);
});
test('live entitlement and parent publication checks exclude revoked gallery and dependent experiences immediately',async()=>{
 await client.gallery.update({where:{id:galleryId},data:{entitlementCode:'gallery.vip'}});
 expect((await searchPublic(indexed,parseSearchQuery({q:key,type:'gallery'}))).items).toEqual([]);
 const journey=await client.narrative.findUniqueOrThrow({where:{id:journeyId}});const service=new NarrativeService(new PrismaNarrativeRepository(client));
 await service.move({id:adminId,roles:['Admin']},journeyId,journey.version,'Archived');
 expect((await searchPublic(indexed,parseSearchQuery({q:key,type:'experiences'}))).items.map(d=>d.id)).not.toContain(experienceId);
});
test('projection changes roll back with source writes; reconciliation is idempotent',async()=>{
 const before=await searchPublic(indexed,parseSearchQuery({q:key,type:'news'}));
 await expect(client.$transaction(async tx=>{await tx.content.update({where:{id:ids[1]},data:{publishedTitle:'ROLLED_BACK'}});await syncPublicSearchSource(tx,'content',ids[1]);throw new Error('ROLLBACK_FIXTURE');})).rejects.toThrow('ROLLBACK_FIXTURE');
 expect(await searchPublic(indexed,parseSearchQuery({q:key,type:'news'}))).toEqual(before);
 await rebuildPublicSearch(client);const once=await searchPublic(indexed,parseSearchQuery({q:key}));await rebuildPublicSearch(client);expect(await searchPublic(indexed,parseSearchQuery({q:key}))).toEqual(once);
 const repaired='repair-'+crypto.randomUUID();await client.content.update({where:{id:ids[1]},data:{publishedBody:repaired}});
 // Raw operator writes cannot serve a stale projection; targeted repair restores it.
 expect((await searchPublic(indexed,parseSearchQuery({q:repaired}))).total).toBe(0);
 const repair=await rebuildPublicSearch(client,{scope:{source:'content',ids:[ids[1]]}});expect(repair.visited).toBe(1);
 expect((await searchPublic(indexed,parseSearchQuery({q:repaired}))).items.map(row=>row.id)).toEqual([ids[1]]);
});

test('republishing a journey restores its published experience after reconciliation during archive',async()=>{
 const service=new NarrativeService(new PrismaNarrativeRepository(client)),actor={id:adminId,roles:['Admin']};
 let journey=await client.narrative.findUniqueOrThrow({where:{id:journeyId}});
 expect(journey.state).toBe('Archived');
 await rebuildPublicSearch(client);
 expect((await searchPublic(indexed,parseSearchQuery({q:key,type:'experiences'}))).total).toBe(0);
 for(const next of ['Draft','Internal Review','Media Review','SEO Review','Published'] as const){await service.move(actor,journeyId,journey.version,next);journey=await client.narrative.findUniqueOrThrow({where:{id:journeyId}});}
 expect((await searchPublic(indexed,parseSearchQuery({q:key,type:'experiences'}))).items.map(row=>row.id)).toContain(experienceId);
 expect(await searchPublic(indexed,parseSearchQuery({q:key,type:'experiences'}))).toEqual(await searchPublic(legacy,parseSearchQuery({q:key,type:'experiences'})));
});
