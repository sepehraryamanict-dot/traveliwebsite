import {afterAll,expect,test} from 'vitest';
import {Prisma} from '@prisma/client';
import {db} from '../../src/lib/db';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {parseDestinationQuery} from '../../src/modules/destinations/domain/discovery';
import {discoverDestinations,readDestinationIndex} from '../../src/modules/destinations/infrastructure/published';
afterAll(()=>db.$disconnect());
test('1002 owned destinations keep a complete index, paginate at 12 and cap map markers at 200',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id};const p='limits-'+crypto.randomUUID(),geo=new GeographyService(db);await geo.save(actor,{id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0});await geo.save(actor,{id:p+'-city',slug:p+'-city',kind:'CITY',countryId:p,parentId:p,name:'QA',sourceReference:'QA',expectedVersion:0});
 const definitions=Array.from({length:1002},(_,i)=>({id:p+'-'+i,definition:{title:'QA '+i,slug:p+'-'+i,kind:'ATTRACTION',primaryPlaceId:p+'-city',nearbyCityIds:[],introduction:'QA',body:'QA',sourceDescription:'QA',checkedDate:'2026-10-20',locationMode:i===201?'HIDDEN':'EXACT',exactPoint:{latitude:i===201?78.123456:10,longitude:i===0?179:i===1?-179:20},categories:[],media:[],bestMonths:[],shortTrip:false,editorPick:false,popular:false,geography:{primary:{id:p+'-city',kind:'CITY',name:'QA',slug:p+'-city'},country:{id:p,name:'QA'}}}}));
 await db.destination.createMany({data:definitions.map(d=>({id:d.id,slug:d.id,kind:'ATTRACTION',definition:d.definition,createdById:actor.id,publishedSearchText:'qa'}))});await db.destinationRevision.createMany({data:definitions.map(d=>({id:d.id+'-rev',destinationId:d.id,version:1,state:'Published',definition:d.definition,authorId:actor.id}))});
 await db.$executeRaw(Prisma.sql`UPDATE "Destination" SET "publishedRevisionId"=id||'-rev',"publishedSlug"=slug,"publishedAt"=now() WHERE id IN (${Prisma.join(definitions.map(d=>d.id))})`);
 await db.publishedDestinationPlace.createMany({data:definitions.map(d=>({destinationId:d.id,revisionId:d.id+'-rev',placeId:p,role:'COUNTRY'}))});
 const now=new Date(),result=await discoverDestinations(parseDestinationQuery({country:p},now),now,db);expect(result.total).toBe(1002);expect(result.items).toHaveLength(12);expect(result.markers).toHaveLength(200);expect(result.truncated).toBe(true);expect(JSON.stringify(result)).not.toContain('78.123456');
 const area=await discoverDestinations(parseDestinationQuery({country:p,area:'1',west:'170',east:'-170',south:'0',north:'20'},now),now,db);expect(area.total).toBe(2);expect(area.markers).toHaveLength(2);
 expect((await readDestinationIndex(db)).filter(d=>d.geography.country.id===p)).toHaveLength(1002);
});
