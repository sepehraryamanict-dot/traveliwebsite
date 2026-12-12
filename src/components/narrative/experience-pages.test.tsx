import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {ExperienceDirectory,ExperienceReader} from './experience-pages';
import {filterExperienceEntries} from './experience-explorer';
import type {PublishedNarrative} from '../../modules/narrative/domain/types';
const journey:PublishedNarrative={id:'journey',kind:'JOURNEY',locale:'fa',slug:'journey',title:'روایت عمومی',body:'متن سفر',journeyIds:[],links:[],publishedAt:new Date('2026-12-01')};
const experience:PublishedNarrative={...journey,id:'exp',kind:'EXPERIENCE',slug:'exp',title:'پیاده‌روی کیش',body:'متن <script>unsafe()</script>',journeyIds:['journey']};
it('renders every approved experience section and stable empty photo frames',()=>{
 const html=renderToStaticMarkup(createElement(ExperienceDirectory,{items:[],journeys:[],images:new Map(),assets:{}}));
 for(const text of ['تجربه‌های سفر','از چه چیزی شروع کنیم؟','تجربه‌ها را پیدا کنید','یک تجربه از نزدیک','پیش از تجربه بدانید','روایت پشت تجربه'])expect(html).toContain(text);
 expect(html).toContain('data-experience-photo="experience-hero"');expect(html).toContain('data-experience-photo="experience-closing"');
 expect(html).not.toContain('href="/fa/experiences/');expect(html).not.toContain('src="/images/experiences/');
});
it('features only experience links and retains real published parent links',()=>{
 const html=renderToStaticMarkup(createElement(ExperienceDirectory,{items:[journey,experience],journeys:[journey],images:new Map(),assets:{}}));
 expect(html).toContain('href="/fa/experiences/exp"');expect(html).not.toContain('href="/fa/experiences/journey"');expect(html).toContain('href="/fa/journeys/journey"');
});
it('combines Persian query with actual parent relation without losing original order',()=>{
 const entries=[{id:'a',title:'سفر کیش',summary:'دریا',href:'/fa/experiences/a',parentIds:['j1']},{id:'b',title:'کیش',summary:'شهر',href:'/fa/experiences/b',parentIds:['j2']}];
 expect(filterExperienceEntries(entries,'كيش','j1')).toEqual([entries[0]]);expect(filterExperienceEntries(entries,'','')).toEqual(entries);expect(filterExperienceEntries(entries,'ناموجود','')).toEqual([]);
});
it('finds a half-spaced Persian title when the visitor types ordinary spaces',()=>{
 const entries=[{id:'a',title:'پیاده‌روی کیش',summary:'متن',href:'/fa/experiences/a',parentIds:['j1']}];
 expect(filterExperienceEntries(entries,'پیاده روی','')).toEqual(entries);
});
it('reads escaped real prose with parent and reviews even without a cover',()=>{
 const html=renderToStaticMarkup(createElement(ExperienceReader,{item:experience,parents:[journey],images:new Map(),links:[],reviews:createElement('p',null,'نظرات واقعی')}));
 expect(html).toContain('&lt;script&gt;unsafe()&lt;/script&gt;');expect(html).not.toContain('<script>unsafe()');expect(html).toContain('/fa/journeys/journey');expect(html).toContain('نظرات واقعی');
 expect(html).not.toContain('تومان');expect(html).not.toContain('فصل مناسب:');
});
