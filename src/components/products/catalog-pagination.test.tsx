import {expect,test} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {CatalogPager} from './catalog-pagination';
test('renders adjacent pages preserving category and rating filters, not all product links',()=>{
 const html=renderToStaticMarkup(<CatalogPager base="/fa/travel-shop" filters={{category:'camping',sort:'rating'}} result={{page:2,pageCount:3,total:55}}/>);
 expect(html).toContain('/fa/travel-shop?category=camping&amp;sort=rating#store-catalog');expect(html).toContain('page=3#store-catalog');expect(html).toContain('صفحهٔ قبل');expect(html).toContain('صفحهٔ بعد');
});
test('provides a way back for an out-of-range page and no pager for a single page',()=>{
 const beyond=renderToStaticMarkup(<CatalogPager base="/fa/jeweli" filters={{}} result={{page:4,pageCount:3,total:55}}/>);expect(beyond).toContain('بازگشت به صفحهٔ اول');expect(beyond).not.toContain('صفحهٔ بعد');
 expect(renderToStaticMarkup(<CatalogPager base="/fa/jeweli" filters={{}} result={{page:1,pageCount:1,total:5}}/>)).toBe('');
});
