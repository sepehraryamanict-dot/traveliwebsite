import {afterAll,expect,test,vi} from 'vitest';
import {db} from '../../src/lib/db';
import {GeographyService,validateCityPlaceIds} from '../../src/modules/destinations/infrastructure/geography';
import {PrismaAccommodationRepository} from '../../src/modules/accommodations/infrastructure/repository';
import {parseAccommodation} from '../../src/modules/accommodations/domain/validation';
import {syncPublishedPlaceLinks} from '../../src/modules/destinations/infrastructure/publication-links';
afterAll(()=>db.$disconnect());
test('governed global geography enforces jurisdiction, admin, CAS and explicit legacy bindings',async()=>{
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});const actor={id:admin.id};const service=new GeographyService(db);const prefix='geo-'+crypto.randomUUID();
 const save=(id:string,kind:string,countryId:string,parentId:string|null)=>service.save(actor,{id,slug:id,kind,countryId,parentId,name:'هم‌نام',sourceReference:'QA fixture',expectedVersion:0});
 const ir=prefix+'-ir',foreign=prefix+'-foreign',region=prefix+'-region',a=prefix+'-a',b=prefix+'-b';
 await save(ir,'COUNTRY',ir,null);await save(foreign,'COUNTRY',foreign,null);await save(region,'REGION',ir,ir);
 const ca=await save(a,'CITY',ir,region),cb=await save(b,'CITY',foreign,foreign);expect(ca.id).not.toBe(cb.id);expect(cb.regionId).toBeUndefined();
 await expect(save(prefix+'-wrong','CITY',foreign,region)).rejects.toThrow('INVALID_HIERARCHY');
 await expect(service.save(actor,{id:a,slug:a,kind:'CITY',countryId:foreign,parentId:foreign,name:'هم‌نام',sourceReference:'QA',expectedVersion:1})).rejects.toThrow('IDENTITY_CONFLICT');
 await expect(service.save(actor,{id:a,slug:a,kind:'CITY',countryId:ir,parentId:region,name:'ویرایش',sourceReference:'QA',expectedVersion:0})).rejects.toThrow('CONFLICT');
 const ordinary=await db.user.create({data:{id:prefix,email:prefix+'@example.test',name:'QA'}});
 await expect(service.listCityOptions({id:ordinary.id},{})).rejects.toThrow('FORBIDDEN');
 await expect(service.listCityOptions({id:'missing'},{})).rejects.toThrow('AUTH_REQUIRED');
 await db.$transaction(tx=>validateCityPlaceIds(tx,[a,b]));await expect(db.$transaction(tx=>validateCityPlaceIds(tx,[ir]))).rejects.toThrow('INVALID_CITY');
 await db.originProvince.create({data:{id:prefix,name:'Legacy',sourceReference:'QA'}});
 await db.originCity.create({data:{id:prefix+'-legacy-city',provinceId:prefix,name:'Legacy city',sourceReference:'QA'}});
 await expect(service.bindLegacy(actor,{originCityId:prefix+'-legacy-city',placeId:a,expectedVersion:0})).rejects.toThrow('UNBOUND_PARENT');
 await service.bindLegacy(actor,{originProvinceId:prefix,placeId:region,expectedVersion:0});
 await service.bindLegacy(actor,{originCityId:prefix+'-legacy-city',placeId:a,expectedVersion:0});
 await expect(service.bindLegacy(actor,{originCityId:prefix+'-legacy-city',placeId:b,expectedVersion:1})).rejects.toThrow('IDENTITY_CONFLICT');
 expect((await service.listCityOptions(actor,{countryId:foreign})).map(p=>p.id)).toEqual([b]);
 expect(await db.auditEvent.count({where:{resourceId:a,action:'geography.place.saved'}})).toBe(1);
});
test('retirement rechecks references after an in-flight publication releases its city lock',async()=>{
 const actor={id:(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id},p='race-'+crypto.randomUUID(),geo=new GeographyService(db);
 await geo.save(actor,{id:p,slug:p,kind:'COUNTRY',countryId:p,name:'QA',sourceReference:'QA',expectedVersion:0});
 const city={id:p+'-city',slug:p+'-city',kind:'CITY',countryId:p,parentId:p,name:'QA',sourceReference:'QA',expectedVersion:0};await geo.save(actor,city);
 const stays=new PrismaAccommodationRepository(db);let row=await stays.create(actor.id,parseAccommodation({title:'QA',slug:p,type:'HOTEL',introduction:'QA',destinationName:'Legacy',destinationSlug:'legacy',sourceDescription:'QA',checkedDate:'2026-10-20'}));
 for(const next of ['Internal Review','Approved','Published'] as const)row=await stays.mutate(actor.id,row.id,row.version,{kind:'move',next});
 const revision=(await db.accommodation.findUniqueOrThrow({where:{id:row.id}})).publishedRevisionId!;
 let release!:()=>void,locked!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;}),ready=new Promise<void>(resolve=>{locked=resolve;});
 const publishing=db.$transaction(async tx=>{await validateCityPlaceIds(tx,[city.id]);locked();await gate;await syncPublishedPlaceLinks(tx,{kind:'stay',id:row.id,revisionId:revision},[city.id]);},{timeout:15000});
 await ready;
 const tagged=new Proxy(db,{get(target,key){if(key==='$transaction')return (fn:Parameters<typeof db.$transaction>[0])=>target.$transaction(async tx=>{await tx.$queryRaw`SELECT set_config('application_name',${p},true)`;return (fn as (tx:import('@prisma/client').Prisma.TransactionClient)=>Promise<unknown>)(tx);},{timeout:15000});return Reflect.get(target,key);}});
 const retiring=new GeographyService(tagged).save(actor,{...city,status:'RETIRED',expectedVersion:1}).then(()=>null,error=>error);
 try{
  await vi.waitFor(async()=>{const rows=await db.$queryRaw<{blocked:boolean}[]>`SELECT cardinality(pg_blocking_pids(pid))>0 AS blocked FROM pg_stat_activity WHERE application_name=${p}`;expect(rows.some(row=>row.blocked)).toBe(true);},{timeout:6000,interval:20});
 }finally{release();await publishing;}
 expect(await retiring).toMatchObject({message:'PLACE_IN_USE'});
 expect((await db.travelPlace.findUniqueOrThrow({where:{id:city.id}})).status).toBe('ACTIVE');
});
