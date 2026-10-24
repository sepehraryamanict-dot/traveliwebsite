import type {PrismaClient} from '@prisma/client';
import {AccommodationService} from '../../src/modules/accommodations/application/service';
import {PrismaAccommodationRepository} from '../../src/modules/accommodations/infrastructure/repository';
import {ContentManagementService} from '../../src/modules/content/application/service';
import {PrismaContentRepository} from '../../src/modules/content/infrastructure/repository';
import {PrismaNarrativeRepository} from '../../src/modules/narrative/infrastructure/repository';

/** Real publication workflows, no fake ratings, bookings or public JSON{} fixtures. */
export async function servicePublicFixture(db:PrismaClient){
 const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}}),actor={id:admin.id,roles:['Admin']};
 const key=crypto.randomUUID();
 const user=await db.user.create({data:{id:key,name:'Service reviewer',email:`${key}@example.test`}});
 const stays=new AccommodationService(new PrismaAccommodationRepository(db));
 let stay=await stays.create(actor,{slug:`stay-${key}`,title:'اقامتگاه آزمون خدمات',type:'ECO_LODGE',introduction:'داده آزمایشی',destinationName:'کاشان',destinationSlug:'kashan',sourceDescription:'Fixture only',checkedDate:'2026-01-01',amenities:[],capacity:2});
 for(const state of ['Internal Review','Approved','Published'] as const)stay=await stays.move(actor,stay.id,stay.version,state);
 const narratives=new PrismaNarrativeRepository(db);
 const input=(kind:'JOURNEY'|'EXPERIENCE',journeyIds:string[]=[])=>({kind,locale:'fa' as const,slug:`${kind.toLowerCase()}-${key}`,title:'روایت آزمون خدمات',body:'Fixture only',journeyIds,links:[]});
 let journey=await narratives.create(admin.id,input('JOURNEY'));
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)journey=await narratives.mutate(admin.id,journey.id,journey.version,{kind:'move',next});
 let experience=await narratives.create(admin.id,input('EXPERIENCE',[journey.id]));
 for(const next of ['Internal Review','Media Review','SEO Review','Published'] as const)experience=await narratives.mutate(admin.id,experience.id,experience.version,{kind:'move',next});
 const tours=new ContentManagementService(new PrismaContentRepository(db));
 let tour=await tours.create(actor,{kind:'tours',locale:'fa',slug:`tour-${key}`,title:'تور آزمون خدمات',body:'Fixture only',tourDraft:{schemaVersion:1,category:'NATURE',experienceIds:[experience.id],schedules:[]}});
 for(const state of ['Internal Review','Approved','Published'] as const)tour=await tours.move(actor,tour.id,tour.version,state);
 return {admin,actor,user,stay,journey,experience,tour,stays,tours,narratives,targets:[{kind:'STAY' as const,id:stay.id},{kind:'TOUR' as const,id:tour.id},{kind:'EXPERIENCE' as const,id:experience.id}]};
}
