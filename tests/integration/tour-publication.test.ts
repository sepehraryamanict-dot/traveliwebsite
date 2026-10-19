import {afterAll,expect,test} from 'vitest';
import {db} from '../../src/lib/db';
import {ContentManagementService} from '../../src/modules/content/application/service';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';
import {readTourExperienceLinks,validateTourExperiences} from '../../src/modules/tours/infrastructure/references';
import type {Prisma} from '@prisma/client';
afterAll(()=>db.$disconnect());
test('two tour edits on one version commit only one revision and one audit event',async()=>{
 const user=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}}),actor={id:user.id,roles:['Admin']};
 const service=new ContentManagementService(new PrismaContentRepository(db));
 const row=await service.create(actor,{kind:'tours',locale:'fa',slug:'cas-'+crypto.randomUUID(),title:'QA CAS',body:'Test only',tourDraft:{schemaVersion:1,experienceIds:[],schedules:[]}});
 const results=await Promise.allSettled(['First','Second'].map(title=>service.edit(actor,row.id,row.version,{title,body:'Test only'})));
 expect(results.filter(x=>x.status==='fulfilled')).toHaveLength(1);
 expect(results.filter(x=>x.status==='rejected')).toHaveLength(1);
 expect(await db.contentRevision.count({where:{contentId:row.id}})).toBe(2);
 expect(await db.auditEvent.count({where:{resourceId:row.id}})).toBe(2);
});
test('parent replacement between discovery and locking is rejected before tour publication',async()=>{
 const actor=(await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}})).id;
 const repository=new PrismaNarrativeRepository(db);
 const input=(kind:'JOURNEY'|'EXPERIENCE',journeyIds:string[]=[])=>({kind,locale:'fa' as const,slug:'lock-'+crypto.randomUUID(),title:'QA lock fixture',body:'Test',journeyIds,links:[]});
 const publish=async(row:Awaited<ReturnType<typeof repository.create>>)=>{for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)row=await repository.mutate(actor,row.id,row.version,{kind:'move',next});return row;};
 const oldParent=await publish(await repository.create(actor,input('JOURNEY')));
 const newParent=await publish(await repository.create(actor,input('JOURNEY')));
 let child=await publish(await repository.create(actor,input('EXPERIENCE',[oldParent.id])));
 child=await repository.mutate(actor,child.id,child.version,{kind:'edit',input:{...input('EXPERIENCE',[newParent.id]),slug:child.slug}});
 for(const next of ['Internal Review','Media Review','SEO Review'] as const)child=await repository.mutate(actor,child.id,child.version,{kind:'move',next});
 await expect(db.$transaction(async tx=>{
   // Real publication interleaved immediately before the real row-lock query.
   const interleaved=new Proxy(tx,{get(target,key){if(key==='$queryRaw')return async(query:Prisma.Sql)=>{await repository.mutate(actor,child.id,child.version,{kind:'move',next:'Published'});return target.$queryRaw(query);};return Reflect.get(target,key);}});
   await validateTourExperiences(interleaved,[child.id]);
 })).rejects.toThrow('CONFLICT');
});
test('tour snapshots are atomic, legacy-safe and cannot be bypassed through generic CMS',async()=>{
 const user=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}}),actor={id:user.id,roles:['Admin']};
 const service=new ContentManagementService(new PrismaContentRepository(db));
 const input={title:'QA tour',body:'Not a real trip',slug:'tour-qa-'+crypto.randomUUID(),locale:'fa' as const,kind:'tours' as const};
 // @ts-expect-error deliberately malformed external input must fail at runtime too
 await expect(service.create(actor,input)).rejects.toThrow();
 // @ts-expect-error authorization precedes malformed external input validation
 await expect(service.create({...actor,roles:['Public']},input)).rejects.toThrow('FORBIDDEN');
 const legacy=await db.content.create({data:{...input,slug:'legacy-'+crypto.randomUUID(),createdById:user.id,publishedTitle:'Old',publishedBody:'Old body',publishedAt:new Date(),publishedRevision:1}});
 expect(legacy.tourDraft).toBeNull();expect(legacy.publishedTour).toBeNull();
 const narrative=new PrismaNarrativeRepository(db);
 let parent=await narrative.create(user.id,{kind:'JOURNEY',locale:'fa',slug:'parent-'+crypto.randomUUID(),title:'QA parent',body:'Test',journeyIds:[],links:[]});
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)parent=await narrative.mutate(user.id,parent.id,parent.version,{kind:'move',next});
 let experience=await narrative.create(user.id,{kind:'EXPERIENCE',locale:'fa',slug:'experience-'+crypto.randomUUID(),title:'QA experience',body:'Test',journeyIds:[parent.id],links:[]});
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await narrative.mutate(user.id,experience.id,experience.version,{kind:'move',next});
 const definition={schemaVersion:1 as const,category:'NATURE' as const,destination:'QA destination',experienceIds:[experience.id],schedules:[]};
 let row=await service.create(actor,{...input,tourDraft:definition});
 for(const next of ['Internal Review','Approved','Published'] as const)row=await service.move(actor,row.id,row.version,next);
 const live=await db.content.findUniqueOrThrow({where:{id:row.id}});expect(live.publishedTour).toMatchObject({destination:'QA destination'});
 row=await service.edit(actor,row.id,row.version,{title:'PRIVATE',body:'PRIVATE',tourDraft:{...definition,destination:'PRIVATE'}});
 expect((await service.published('fa')).find(x=>x.id===row.id)?.tour).toMatchObject({destination:'QA destination'});
 await expect(service.edit(actor,row.id,row.version-1,{title:'stale',body:'stale'})).rejects.toThrow('CONFLICT');
 const revisions=await db.contentRevision.count({where:{contentId:row.id}});
 for(const next of ['Internal Review','Approved'] as const)row=await service.move(actor,row.id,row.version,next);
 await narrative.mutate(user.id,parent.id,parent.version,{kind:'move',next:'Archived'});
 expect(await readTourExperienceLinks([experience.id],db)).toEqual([]);
 await expect(service.move(actor,row.id,row.version,'Published')).rejects.toThrow('INVALID_TOUR_EXPERIENCE');
 expect(await db.contentRevision.count({where:{contentId:row.id}})).toBe(revisions+2);
 await service.move(actor,row.id,row.version,'Archived');
 expect((await db.content.findUniqueOrThrow({where:{id:row.id}})).publishedTour).toBeNull();
});
