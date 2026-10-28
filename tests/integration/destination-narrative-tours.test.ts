import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
afterAll(()=>db.$disconnect());
test('multi-country published tour and narrative locations do not follow draft edits',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id};const p='trip-'+crypto.randomUUID();const geo=new GeographyService(db);const cityIds:string[]=[];
 for(const suffix of ['ir','foreign']){const c=p+'-'+suffix;await geo.save(actor,{id:c,slug:c,kind:'COUNTRY',countryId:c,name:suffix,sourceReference:'QA',expectedVersion:0});await geo.save(actor,{id:c+'-city',slug:c+'-city',kind:'CITY',countryId:c,parentId:c,name:'Same name',sourceReference:'QA',expectedVersion:0});cityIds.push(c+'-city');}
 const narratives=new PrismaNarrativeRepository(db);const value={kind:'JOURNEY' as const,locale:'fa' as const,title:'QA',slug:p,body:'QA',journeyIds:[],links:[],destinationPlaceIds:cityIds};let journey=await narratives.create(actor.id,value);
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)journey=await narratives.mutate(actor.id,journey.id,journey.version,{kind:'move',next});
 expect(await db.publishedNarrativePlace.count({where:{sourceId:journey.id}})).toBe(2);
 let experience=await narratives.create(actor.id,{...value,kind:'EXPERIENCE',slug:p+'-experience',journeyIds:[journey.id]});for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await narratives.mutate(actor.id,experience.id,experience.version,{kind:'move',next});
 const tours=new PrismaContentRepository(db);const tourDraft={schemaVersion:1 as const,category:'INTERNATIONAL' as const,experienceIds:[experience.id],schedules:[],destinationPlaceIds:cityIds};let tour=await tours.create(actor.id,{kind:'tours',locale:'fa',slug:p,title:'QA tour',body:'QA',tourDraft});tour=await tours.mutate(actor.id,tour.id,tour.version,{state:'Published'});
 const publishedVersion=tour.version;expect((await db.publishedTourPlace.findMany({where:{sourceId:tour.id}})).map(r=>r.revisionVersion)).toEqual([publishedVersion,publishedVersion]);
 await tours.mutate(actor.id,tour.id,tour.version,{state:'Draft',tourDraft:{...tourDraft,destinationPlaceIds:[]}});expect(await db.publishedTourPlace.count({where:{sourceId:tour.id}})).toBe(2);
 await tours.mutate(actor.id,tour.id,tour.version+1,{state:'Archived'});expect(await db.publishedTourPlace.count({where:{sourceId:tour.id}})).toBe(0);
 journey=await narratives.mutate(actor.id,journey.id,journey.version,{kind:'edit',input:{...value,destinationPlaceIds:[]}});expect(await db.publishedNarrativePlace.count({where:{sourceId:journey.id}})).toBe(2);
 await narratives.mutate(actor.id,journey.id,journey.version,{kind:'move',next:'Archived'});expect(await db.publishedNarrativePlace.count({where:{sourceId:journey.id}})).toBe(0);
});
