import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {GeographyService} from '../../src/modules/destinations/infrastructure/geography';
import {AccommodationService} from '../../src/modules/accommodations/application/service';
import {PrismaAccommodationRepository} from '../../src/modules/accommodations/infrastructure/repository';
import {readRelatedCityContent} from '../../src/modules/destinations/infrastructure/related';
afterAll(()=>db.$disconnect());
test('city recommendations use only owned current public snapshots and disappear on archive',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id,roles:['Admin']};const p='related-'+crypto.randomUUID(),g=new GeographyService(db);await g.save(actor,{id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0});await g.save(actor,{id:p+'-city',slug:p+'-city',kind:'CITY',countryId:p,parentId:p,name:'QA city',sourceReference:'QA',expectedVersion:0});
 const s=new AccommodationService(new PrismaAccommodationRepository(db));const input={title:'PUBLIC',slug:p,type:'HOTEL',introduction:'QA',destinationName:'Legacy',destinationSlug:'legacy',sourceDescription:'QA',checkedDate:'2026-10-19',destinationPlaceIds:[p+'-city']};let stay=await s.create(actor,input);for(const state of ['Internal Review','Approved','Published']as const)stay=await s.move(actor,stay.id,stay.version,state);
 stay=await s.edit(actor,stay.id,stay.version,{...input,title:'PRIVATE',slug:p+'-private'});
 const groups=await readRelatedCityContent(p+'-city',{},db);expect(groups.stays.items).toEqual([{id:stay.id,title:'PUBLIC',href:'/fa/stays/'+p}]);expect(groups.stays.total).toBe(1);expect(groups.souvenirs.items).toEqual([]);
 await s.move(actor,stay.id,stay.version,'Archived');expect((await readRelatedCityContent(p+'-city',{},db)).stays.items).toEqual([]);
});
