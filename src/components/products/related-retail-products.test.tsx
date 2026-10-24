import {expect,test,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {PublicProduct} from '../../modules/products/domain/types';
const mocks=vi.hoisted(()=>({findMany:vi.fn()}));
vi.mock('../../lib/db',()=>({db:{product:{findMany:mocks.findMany}}}));
import {RelatedRetailProducts} from './related-retail-products';
const product:PublicProduct={id:'p1',storefront:'TRAVEL_SHOP',seedOnly:false,sku:'p1',categoryId:'c1',categorySlug:'camping',categoryName:'کمپینگ',slug:'p1',title:'محصول',body:'شرح',specifications:[],currency:'IRR',publishedAt:new Date()};
test('related choices use published category, bounded query and honest non-ranking labels',async()=>{
 mocks.findMany.mockResolvedValue([{id:'p2',publishedAt:new Date(),publishedSlug:'p2',publishedRevision:{definition:{...product,id:undefined,slug:'p2',title:'محصول دوم'}}}]);
 const html=renderToStaticMarkup(await RelatedRetailProducts({product}));
 expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({take:4,where:expect.objectContaining({publishedRevision:{is:{definition:{path:['categoryId'],equals:'c1'}}}})}));
 expect(html).toContain('/fa/compare?ids=p1,p2');expect(html).toContain('رتبه‌بندی کیفیت یا توصیهٔ شخصی الی نیست');
 mocks.findMany.mockClear();expect(await RelatedRetailProducts({product:{...product,storefront:'JEWELI'}})).toBeNull();expect(mocks.findMany).not.toHaveBeenCalled();
 mocks.findMany.mockRejectedValue(new Error('offline'));expect(await RelatedRetailProducts({product})).toBeNull();
});
