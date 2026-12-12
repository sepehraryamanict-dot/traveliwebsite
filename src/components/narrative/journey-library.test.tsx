import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {JourneyLibrary,JourneyNotebook} from './journey-library';
import type {PublishedNarrative} from '../../modules/narrative/domain/types';
const story:PublishedNarrative={id:'trip-1',kind:'JOURNEY',locale:'fa',slug:'first-trip',title:'از کوچه تا دریا',body:'آغاز سفر\n\nادامه سفر',journeyIds:[],links:[],publishedAt:new Date('2026-12-01')};
it('opens only real journey notebooks and keeps experiences out of the library',()=>{
 const html=renderToStaticMarkup(createElement(JourneyLibrary,{items:[story,{...story,id:'experience',kind:'EXPERIENCE',slug:'experience'}],images:new Map()}));
 expect(html).toContain('/fa/journeys/first-trip');expect(html).not.toContain('/fa/journeys/experience');
 expect(html).toContain('از کوچه تا دریا');expect(html).toContain('مجله تراولی');
});
it('keeps the empty library usable without fake stories or broken hero image',()=>{
 const html=renderToStaticMarkup(createElement(JourneyLibrary,{items:[],images:new Map()}));
 expect(html).not.toContain('هنوز دفتری به این کتابخانه اضافه نشده');expect(html).toContain('id="library"');expect(html).toContain('id="reading-room"');expect(html).toContain('/fa/gallery');
 expect(html).not.toContain('href="/fa/journeys/');expect(html).not.toContain('src="/images/journeys/library-hero');
});
it('retains notebook identity and real body when opened directly',()=>{
 const html=renderToStaticMarkup(createElement(JourneyNotebook,{item:story,experiences:[],images:new Map(),links:[]}));
 expect(html).toContain('از کوچه تا دریا');expect(html).toContain('آغاز سفر');expect(html).toContain('ادامه سفر');
 expect(html).toContain('/fa/journeys#library');expect(html).not.toContain('فصل اول');
});
it('renders the approved editorial sections and honest photo frames before assets arrive',()=>{
 const html=renderToStaticMarkup(createElement(JourneyLibrary,{items:[],images:new Map()}));
 for(const title of ['دفتر روی میز','دفترهای یک سرزمین','در امتداد یک حال‌وهوا','از نگاه الی','از دفترها تا قاب‌ها'])expect(html).toContain(title);
 expect(html).toContain('data-photo-slot="library-desk"');
 expect(html).toContain('data-photo-slot="library-portrait"');
 expect(html).toContain('data-photo-slot="library-closing"');
 expect(html).not.toContain('href="/fa/journeys/');
});
it('uses a supplied editorial photo in its own frame without replacing a real story cover',()=>{
 const html=renderToStaticMarkup(createElement(JourneyLibrary,{items:[story],images:new Map([['trip-1','/api/narrative/trip-1/media']]),editorialImages:{'library-portrait':'/images/journeys/library-portrait.webp'}}));
 expect(html).toContain('/images/journeys/library-portrait.webp');expect(html).toContain('/api/narrative/trip-1/media');
});
it('connects collection links to actual published membership and filters the library',()=>{
 const selected={...story,editorial:{collectionIds:['slow' as const],chapters:[]}};
 const other={...story,id:'other',slug:'other-trip',title:'روایت دیگر'};
 const html=renderToStaticMarkup(createElement(JourneyLibrary,{items:[selected],allItems:[selected,other],collection:'slow',images:new Map()}));
 expect(html).toContain('/fa/journeys?collection=slow#library');expect(html).not.toContain('/fa/journeys?collection=nature');expect(html).not.toContain('/fa/journeys/other-trip');
});
it('renders chapter navigation, approved inline photos, author and travel without treating text as markup',()=>{
 const item={...story,editorial:{collectionIds:[],author:{name:'راوی واقعی'},travel:{destination:'یزد',duration:'سه روز'},chapters:[{id:'arrival',title:'رسیدن',body:'فصل <b>اول</b>',photos:[{mediaId:'safe-photo',alt:'شرح تصویر',caption:'زیرنویس',credit:'عکاس'}]}]}};
 const html=renderToStaticMarkup(createElement(JourneyNotebook,{item,experiences:[],images:new Map(),links:[],chapterImages:new Map([['safe-photo','/api/narrative/trip-1/media/safe-photo']])}));
 expect(html).toContain('href="#chapter-arrival"');expect(html).toContain('id="chapter-arrival"');expect(html).toContain('فصل &lt;b&gt;اول&lt;/b&gt;');expect(html).toContain('زیرنویس');expect(html).toContain('راوی واقعی');expect(html).toContain('سه روز');expect(html).toContain('/api/narrative/trip-1/media/safe-photo');
 const withdrawn=renderToStaticMarkup(createElement(JourneyNotebook,{item,experiences:[],images:new Map(),links:[],chapterImages:new Map()}));expect(withdrawn).not.toContain('src="/api/narrative/trip-1/media/safe-photo"');
});
