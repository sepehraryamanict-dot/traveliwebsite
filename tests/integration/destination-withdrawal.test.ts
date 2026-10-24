import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {DestinationService} from '../../src/modules/destinations/application/service';
import {PrismaAccommodationRepository} from '../../src/modules/accommodations/infrastructure/repository';
import {parseAccommodation} from '../../src/modules/accommodations/domain/validation';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
afterAll(()=>db.$disconnect());
test('destination withdrawal remains possible after media visibility is revoked',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id},p='revoke-'+crypto.randomUUID();
 const asset=await db.mediaAsset.upsert({where:{storageKey:'destinations/concept-landscape'},create:{storageKey:'destinations/concept-landscape',mimeType:'image/svg+xml',alt:'Concept',visibility:'public'},update:{}});
 const rollback=new Error('ROLLBACK_TEST_FIXTURE');
 await expect(db.$transaction(async tx=>{
  // Keep the shared asset revocation invisible to parallel tests and roll it back.
  const client=new Proxy(db,{get(target,key){if(key==='$transaction')return (fn:(value:typeof tx)=>Promise<unknown>)=>fn(tx);return Reflect.get(target,key);}});
  const geo=new GeographyService(client),service=new DestinationService(client);
  await geo.save(actor,{id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0});
  await geo.save(actor,{id:p+'-city',slug:p+'-city',kind:'CITY',countryId:p,parentId:p,name:'QA',sourceReference:'QA',expectedVersion:0});
  let row=await service.create(actor,{title:'QA',slug:p,kind:'CITY',primaryPlaceId:p+'-city',introduction:'QA',body:'QA',sourceDescription:'QA',checkedDate:'2026-10-20',locationMode:'HIDDEN',media:[{mediaId:asset.id,alt:'Concept',attribution:'QA',rightsEvidence:'QA'}]});
  for(const next of ['Internal Review','Approved','Published'] as const)row=await service.move(actor,row.id,row.version,next);
  await tx.mediaAsset.update({where:{id:asset.id},data:{visibility:'private'}});
  row=await service.move(actor,row.id,row.version,'Archived');
  expect(row.publishedRevisionId).toBeNull();expect(await tx.publishedDestinationPlace.count({where:{destinationId:row.id}})).toBe(0);
  throw rollback;
 },{timeout:15000})).rejects.toBe(rollback);
});

// A draft can reference a city which is subsequently retired because only
// published relationships protect it. Withdrawal must not publish that draft.
test.each(['destination','stay','tour'] as const)('%s can be withdrawn despite a retired draft city',async kind=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id};
 const geo=new GeographyService(db),p='withdraw-'+crypto.randomUUID();
 const country={id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0};
 await geo.save(actor,country);
 const city=(suffix:string)=>({id:p+suffix,slug:p+suffix,kind:'CITY',countryId:p,parentId:p,name:suffix,sourceReference:'QA',expectedVersion:0});
 await geo.save(actor,city('-a'));await geo.save(actor,city('-b'));
 if(kind==='destination'){
  const service=new DestinationService(db),value={title:'QA',slug:p,kind:'CITY',primaryPlaceId:p+'-a',introduction:'QA',body:'QA',sourceDescription:'QA',checkedDate:'2026-10-20',locationMode:'HIDDEN'};
  let row=await service.create(actor,value);for(const next of ['Internal Review','Approved','Published'] as const)row=await service.move(actor,row.id,row.version,next);
  row=await service.edit(actor,row.id,row.version,{...value,primaryPlaceId:p+'-b'});
  await geo.save(actor,{...city('-b'),status:'RETIRED',expectedVersion:1});
  await expect(service.move(actor,row.id,row.version,'Published')).rejects.toThrow();
  await service.move(actor,row.id,row.version,'Archived');
  expect((await db.destination.findUniqueOrThrow({where:{id:row.id}})).publishedRevisionId).toBeNull();
  expect(await db.publishedDestinationPlace.count({where:{destinationId:row.id}})).toBe(0);
 }else if(kind==='stay'){
  const service=new PrismaAccommodationRepository(db),value=parseAccommodation({title:'QA stay',slug:p,type:'HOTEL',introduction:'QA',destinationName:'Legacy',destinationSlug:'legacy',sourceDescription:'QA',checkedDate:'2026-10-20',destinationPlaceIds:[p+'-a']});
  let row=await service.create(actor.id,value);for(const next of ['Internal Review','Approved','Published'] as const)row=await service.mutate(actor.id,row.id,row.version,{kind:'move',next});
  row=await service.mutate(actor.id,row.id,row.version,{kind:'edit',input:{...value,destinationPlaceIds:[p+'-b']}});
  await geo.save(actor,{...city('-b'),status:'RETIRED',expectedVersion:1});
  await service.mutate(actor.id,row.id,row.version,{kind:'move',next:'Archived'});
  expect((await db.accommodation.findUniqueOrThrow({where:{id:row.id}})).publishedRevisionId).toBeNull();
  expect(await db.publishedStayPlace.count({where:{sourceId:row.id}})).toBe(0);
 }else{
  const narratives=new PrismaNarrativeRepository(db),narrative={kind:'JOURNEY' as const,locale:'fa' as const,title:'QA',slug:p,body:'QA',journeyIds:[],links:[]};
  let journey=await narratives.create(actor.id,narrative);
  for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)journey=await narratives.mutate(actor.id,journey.id,journey.version,{kind:'move',next});
  let experience=await narratives.create(actor.id,{...narrative,kind:'EXPERIENCE',slug:p+'-exp',journeyIds:[journey.id]});
  for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await narratives.mutate(actor.id,experience.id,experience.version,{kind:'move',next});
  const service=new PrismaContentRepository(db),tourDraft={schemaVersion:1 as const,category:'DOMESTIC' as const,experienceIds:[experience.id],schedules:[],destinationPlaceIds:[p+'-a']};
  let row=await service.create(actor.id,{kind:'tours',locale:'fa',slug:p,title:'QA tour',body:'QA',tourDraft});
  row=await service.mutate(actor.id,row.id,row.version,{state:'Published'});
  row=await service.mutate(actor.id,row.id,row.version,{state:'Draft',tourDraft:{...tourDraft,destinationPlaceIds:[p+'-b']}});
  await geo.save(actor,{...city('-b'),status:'RETIRED',expectedVersion:1});
  await service.mutate(actor.id,row.id,row.version,{state:'Archived'});
  expect((await db.content.findUniqueOrThrow({where:{id:row.id}})).publishedRevision).toBeNull();
  expect(await db.publishedTourPlace.count({where:{sourceId:row.id}})).toBe(0);
 }
 expect(await db.auditEvent.count({where:{action:{endsWith:'.Archived'},resourceId:{not:''}}})).toBeGreaterThan(0);
});
