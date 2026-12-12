vi.mock('../../../modules/gallery/catalog-reader',()=>({loadGalleryExperience:(...args:unknown[])=>mocks.experience(...args)}));
import {beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({items:vi.fn(),offers:vi.fn(),experience:vi.fn()}));
vi.mock('../../../lib/auth/viewer',()=>({viewerId:async()=>null}));
vi.mock('../../../modules/gallery/service',()=>({galleryItems:mocks.items}));
vi.mock('../../../modules/commerce/infrastructure/photo-runtime',()=>({photoOfferReader:{publicList:mocks.offers}}));
import Page,{generateMetadata} from './page';
beforeEach(()=>{vi.clearAllMocks();mocks.experience.mockResolvedValue(null);mocks.items.mockResolvedValue([]);mocks.offers.mockResolvedValue([]);});
test('VIP discovery selects only its tier, exposes an empty-state recovery and is not indexed',async()=>{
 const props={searchParams:Promise.resolve({access:'vip'})};const html=renderToStaticMarkup(await Page(props));
 expect(mocks.items).toHaveBeenCalledWith(null,'vip',undefined);expect(html).toContain('عکس‌های VIP');expect(html).toContain('هنوز تصویری');
 expect((await generateMetadata(props)).robots).toEqual({index:false,follow:false});
});
test('invalid or repeated filters never silently fetch every gallery',async()=>{
 const props={searchParams:Promise.resolve({access:['public','vip']})};const html=renderToStaticMarkup(await Page(props));
 expect(mocks.items).not.toHaveBeenCalled();expect(html).toContain('فیلتر گالری معتبر نیست');expect(html).toContain('href="/fa/gallery"');
});

test('search matches public metadata only and preserves locked purchase/detail behavior',async()=>{
 mocks.items.mockResolvedValue([
  {id:'visible',title:'کویر',publicPreview:'نور صبح',locked:false,body:'PRIVATE_BODY',mediaUrl:'/api/gallery/visible/media'},
  {id:'locked',title:'کوهستان',publicPreview:'روایت سفر',locked:true},
 ]);
 const html=renderToStaticMarkup(await Page({searchParams:Promise.resolve({q:'PRIVATE_BODY'})}));
 expect(html).not.toContain('id="gallery-visible"');
 expect(html).toContain('هنوز تصویری');
 const lockedHtml=renderToStaticMarkup(await Page({searchParams:Promise.resolve({q:'کوهستان'})}));
 expect(lockedHtml).toContain('id="gallery-locked"');
 expect(lockedHtml).toContain('قفل شده');
 expect(lockedHtml).not.toContain('/api/gallery/locked/media');
 expect((await generateMetadata({searchParams:Promise.resolve({q:'نور'})})).robots).toEqual({index:false,follow:false});
});

test('every gallery entry has a detail action and active filters can be removed independently',async()=>{
 mocks.items.mockResolvedValue([{id:'locked',title:'کوه',publicPreview:'روایت',locked:true}]);
 const html=renderToStaticMarkup(await Page({searchParams:Promise.resolve({access:'vip',category:'desert',q:'کوه'})}));
 expect(html).toContain('href="/fa/gallery/locked"');
 expect(html).toContain('aria-label="حذف فیلتر دسته‌بندی"');
 expect(html).toContain('aria-label="حذف فیلتر مجموعه"');
 expect(html).toContain('aria-label="حذف فیلتر جست‌وجو"');
 expect(html).toContain('۱ تصویر');
 expect(html).not.toContain('/api/gallery/locked/media');
});


test('first catalog publication does not hide the existing legacy VIP archive',async()=>{
 mocks.experience.mockResolvedValue({publishedTotal:1,result:{items:[],total:0,page:1,pageSize:12},categories:[],featured:[],latest:[],destinations:[],stories:[]});
 mocks.items.mockResolvedValue([{id:'legacy-vip',title:'اثر قبلی',publicPreview:'آرشیو',locked:true}]);
 const html=renderToStaticMarkup(await Page({searchParams:Promise.resolve({access:'vip'})}));
 expect(html).toContain('id="gallery-legacy-vip"');
});
