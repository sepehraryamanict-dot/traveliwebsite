import {beforeEach,expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
const mocks=vi.hoisted(()=>({items:vi.fn(),offers:vi.fn()}));
vi.mock('../../../lib/auth/viewer',()=>({viewerId:async()=>null}));
vi.mock('../../../modules/gallery/service',()=>({galleryItems:mocks.items}));
vi.mock('../../../modules/commerce/infrastructure/photo-runtime',()=>({photoOfferReader:{publicList:mocks.offers}}));
import Page,{generateMetadata} from './page';
beforeEach(()=>{vi.clearAllMocks();mocks.items.mockResolvedValue([]);mocks.offers.mockResolvedValue([]);});
test('VIP discovery selects only its tier, exposes an empty-state recovery and is not indexed',async()=>{
 const props={searchParams:Promise.resolve({access:'vip'})};const html=renderToStaticMarkup(await Page(props));
 expect(mocks.items).toHaveBeenCalledWith(null,'vip',undefined);expect(html).toContain('عکس‌های VIP');expect(html).toContain('هنوز تصویری');
 expect((await generateMetadata(props)).robots).toEqual({index:false,follow:false});
});
test('invalid or repeated filters never silently fetch every gallery',async()=>{
 const props={searchParams:Promise.resolve({access:['public','vip']})};const html=renderToStaticMarkup(await Page(props));
 expect(mocks.items).not.toHaveBeenCalled();expect(html).toContain('فیلتر گالری معتبر نیست');expect(html).toContain('href="/fa/gallery"');
});
