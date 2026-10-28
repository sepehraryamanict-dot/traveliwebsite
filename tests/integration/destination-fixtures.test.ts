import {beforeAll,afterAll,expect,test,vi} from 'vitest';
import {PrismaClient} from '@prisma/client';
import {startTestDatabase} from './setup';
import {seedDestinationPreview} from '../../src/modules/destinations/infrastructure/seed';
import {readPublishedDestination,readCityAttractions,discoverDestinations} from '../../src/modules/destinations/infrastructure/published';
import {parseDestinationQuery} from '../../src/modules/destinations/domain/discovery';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {DestinationService} from '../../src/modules/destinations/application/service';
// Fixture ownership depends on the original seeded Admin, not unrelated test admins.
let db:PrismaClient,cluster:Awaited<ReturnType<typeof startTestDatabase>>;
beforeAll(async()=>{cluster=await startTestDatabase();db=new PrismaClient({datasources:{db:{url:cluster.url}}});},60000);
afterAll(async()=>{await db?.$disconnect();await cluster?.stop();});
test('unchanged first-generation preview content can be upgraded without overwriting an owner draft',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id},geo=new GeographyService(db),service=new DestinationService(db);
 await geo.save(actor,{id:'ir',slug:'iran',kind:'COUNTRY',countryId:'ir',name:'ایران',sourceReference:'QA',expectedVersion:0});
 await geo.save(actor,{id:'ir-tehran',slug:'tehran-city',kind:'CITY',countryId:'ir',parentId:'ir',name:'تهران',sourceReference:'QA',expectedVersion:0});
 let row=await service.create(actor,{slug:'preview-golestan',title:'کاخ گلستان ـ نمونه محلی',kind:'ATTRACTION',primaryPlaceId:'ir-tehran',introduction:'First generation',body:'First generation',sourceDescription:'QA',checkedDate:'2026-10-20',locationMode:'HIDDEN'});
 await db.destination.update({where:{id:row.id},data:{seedOnly:true}});for(const next of ['Internal Review','Approved','Published'] as const)row=await service.move(actor,row.id,row.version,next);
 await seedDestinationPreview(db);
 expect((await readPublishedDestination('preview-golestan',db))?.shortTrip).toBe(true);
 expect((await db.destination.findUniqueOrThrow({where:{id:row.id}})).version).toBe(8);
});
test('preview fixtures are sourced, idempotent, never overwrite edits and disappear in production',async()=>{
 await seedDestinationPreview(db);expect(await db.destination.count({where:{seedOnly:true,publishedSlug:{startsWith:'preview-'}}})).toBe(6);
 const row=await db.destination.findUniqueOrThrow({where:{slug:'preview-tehran'}});await db.destination.update({where:{id:row.id},data:{definition:{...(row.definition as object),title:'Owner draft'}}});await seedDestinationPreview(db);expect((await db.destination.findUniqueOrThrow({where:{id:row.id}})).definition).toHaveProperty('title','Owner draft');
 expect(await readPublishedDestination('preview-tehran',db)).toHaveProperty('title','تهران ـ نمونه محلی');
 expect((await readCityAttractions('ir-tehran',db)).find(g=>g.category==='historical')?.items.map(i=>i.slug)).toContain('preview-golestan');
 vi.stubEnv('NODE_ENV','production');try{expect(await readPublishedDestination('preview-tehran',db)).toBeNull();}finally{vi.unstubAllEnvs();}
});
test('local examples populate every discovery section without invented popularity and remain idempotent',async()=>{
 await seedDestinationPreview(db);const now=new Date('2026-10-20T12:00:00Z');
 const result=await discoverDestinations(parseDestinationQuery({},now),now,db);
 expect(result.sections).toHaveLength(8);
 for(const section of result.sections)expect(section.items.length,section.key).toBeGreaterThan(0);
 expect(result.sections.find(s=>s.key==='popular')?.title).toBe('مقاصد پیشنهادی');
 expect((await readPublishedDestination('preview-lut',db))?.geography.primary.id).toBe('ir-lut-region');
 const before=await db.destinationRevision.count({where:{destination:{seedOnly:true}}});await seedDestinationPreview(db);
 expect(await db.destinationRevision.count({where:{destination:{seedOnly:true}}})).toBe(before);
});
