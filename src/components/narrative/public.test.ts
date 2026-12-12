import {beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({read:vi.fn(),links:vi.fn(),cover:vi.fn()}));
vi.mock('../../modules/narrative/infrastructure/published',()=>({readPublishedNarratives:mocks.read,readNarrativeLinks:mocks.links}));
vi.mock('../../modules/narrative/infrastructure/cover',()=>({publishedNarrativeCoverKey:mocks.cover}));
vi.mock('../ratings/service-reviews',()=>({ServiceReviews:async()=>null}));
vi.mock('next/navigation',()=>({notFound:()=>{throw new Error('NOT_FOUND');}}));
import {NarrativeList,NarrativeDetail,narrativeMetadata} from './public';
const parent={id:'parent',kind:'JOURNEY',locale:'fa',slug:'parent',title:'عنوان عمومی',body:'متن <script>unsafe()</script>',journeyIds:[],links:[],publishedAt:new Date('2026-10-13T00:00:00Z')};
const child={...parent,id:'child',kind:'EXPERIENCE',slug:'child',title:'تجربه عمومی',journeyIds:['parent']};
beforeEach(()=>{vi.resetAllMocks();mocks.read.mockResolvedValue([parent,child]);mocks.links.mockResolvedValue([]);mocks.cover.mockResolvedValue(null);});
test('narrative detail escapes snapshot copy and connects approved children and parent routes',async()=>{
 const html=renderToStaticMarkup(await NarrativeDetail({kind:'JOURNEY',slug:'parent'}));expect(html).toContain('&lt;script&gt;unsafe()&lt;/script&gt;');expect(html).not.toContain('<script>unsafe()');expect(html).toContain('href="/fa/experiences/child"');
 expect(renderToStaticMarkup(await NarrativeDetail({kind:'EXPERIENCE',slug:'child'}))).toContain('href="/fa/journeys/parent"');
 expect(await narrativeMetadata('JOURNEY','parent')).toMatchObject({title:'عنوان عمومی | TRAVELI',robots:{index:true}});
});
test('missing or dependency-hidden details are404 and empty list does not invent narratives',async()=>{
 mocks.read.mockResolvedValue([]);await expect(NarrativeDetail({kind:'EXPERIENCE',slug:'child'})).rejects.toThrow('NOT_FOUND');
 const html=renderToStaticMarkup(await NarrativeList({kind:'JOURNEY'}));expect(html).toContain('هنوز دفتری به این کتابخانه اضافه نشده');expect(html).not.toContain('عنوان عمومی');
});
test('infrastructure errors are controlled and cannot expose raw database failures in metadata or body',async()=>{
 mocks.read.mockRejectedValue(new Error('PRIVATE_DATABASE_FAILURE'));expect(renderToStaticMarkup(await NarrativeDetail({kind:'JOURNEY',slug:'parent'}))).not.toContain('PRIVATE_DATABASE_FAILURE');expect(await narrativeMetadata('JOURNEY','parent')).toMatchObject({robots:{index:false}});
});
test('experience infrastructure failure identifies the right page without hiding it as an empty list',async()=>{
 mocks.read.mockRejectedValue(new Error('PRIVATE_DATABASE_FAILURE'));
 const html=renderToStaticMarkup(await NarrativeList({kind:'EXPERIENCE'}));
 expect(html).toContain('تجربه‌های سفر');expect(html).toContain('موقتاً');expect(html).not.toContain('هنوز تجربه‌ای منتشر نشده');
});
test('related public links and supported cover use server-owned paths only',async()=>{
 mocks.links.mockResolvedValue([{kind:'product',id:'product',title:'محصول مرتبط',href:'/fa/jeweli/sample'}]);mocks.cover.mockResolvedValue('narrative-local/desert.svg');
 const html=renderToStaticMarkup(await NarrativeDetail({kind:'EXPERIENCE',slug:'child'}));expect(html).toContain('href="/fa/jeweli/sample"');expect(html).toContain('/api/narrative/child/media');
});
