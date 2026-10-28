import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {TourDirectory} from './tour-directory';
import {TourDetailView} from './tour-detail';
import {parseTourQuery} from '../../modules/tours/domain/validation';
test('invalid filters offer recovery and no payment action',()=>{const html=renderToStaticMarkup(<TourDirectory query={parseTourQuery({category:'bad'})} sections={[]}/>);expect(html).toContain('فیلتر نامعتبر');expect(html).toContain('پاک کردن فیلترها');expect(html).not.toContain('/fa/checkout');});
test('legacy details explicitly avoid fake schedules or booking claims',()=>{const html=renderToStaticMarkup(<TourDetailView now={new Date()} item={{id:'old',slug:'old',title:'Legacy',body:'Body',publishedAt:new Date(),tour:null}}/>);expect(html).toContain('زمان اجرا اعلام نشده');expect(html).toContain('اطلاعات مستقیم برگزارکننده ثبت نشده');expect(html).not.toContain('/fa/checkout');});
test('detail uses the request clock rather than its own wall clock',()=>{
 const html=renderToStaticMarkup(<TourDetailView now={new Date('2099-01-01T00:00:00Z')} item={{id:'one',slug:'one',title:'Trip',body:'Text',publishedAt:new Date('2026-01-01'),tour:{schemaVersion:1,category:'NATURE',experienceIds:['x'],schedules:[{id:'s',startsAt:'2090-01-01T09:00:00Z',endsAt:'2090-01-01T10:00:00Z',timeZone:'UTC',status:'SCHEDULED'}]}}}/>);
 expect(html).toContain('برگزارشده');expect(html).not.toContain('>پیش‌رو<');
});
