import {expect, test} from 'vitest';
import {collectionTours, getCollection, upcomingTours} from './collections';
import type {PublicTour} from './types';
const now = new Date('2026-12-02T10:00:00Z');
const trip = (title:string, status:'SCHEDULED'|'CANCELLED'='SCHEDULED'):PublicTour => ({id:title,slug:title,title,body:'',publishedAt:now,tour:{schemaVersion:1,category:'NATURE',experienceIds:[],schedules:[{id:'s',startsAt:'2026-12-05T10:00:00Z',endsAt:'2026-12-06T10:00:00Z',timeZone:'Asia/Tehran',status}]}});
test('last minute is explicit, never inferred from an approaching departure',()=>{
 expect(collectionTours([trip('تور کویر'),trip('تور لحظه‌آخری کویر')],'last-minute',now).map(x=>x.title)).toEqual(['تور لحظه‌آخری کویر']);
});
test('discovery excludes cancelled and completed tours and orders departures',()=>{
 const old=trip('old'); old.tour!.schedules[0].endsAt='2026-01-01T10:00:00Z';
 expect(upcomingTours([trip('cancelled','CANCELLED'),old,trip('live')],now).map(x=>x.title)).toEqual(['live']);
});
test('international festivals require both an event category and explicit international context',()=>{
 const event=trip('فستیوال خارجی موسیقی');event.tour!.category='FESTIVAL_EVENT';
 expect(collectionTours([event,trip('فستیوال خارجی کمپینگ')],'international-festivals',now)).toEqual([event]);
 expect(getCollection('unknown')).toBeUndefined();
 expect(getCollection('constructor')).toBeUndefined();
});
