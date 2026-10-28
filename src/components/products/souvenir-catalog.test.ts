import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SouvenirCatalog } from './souvenir-catalog';
it('renders an honest empty catalog without unusable filters or invented products', () => {
  const html = renderToStaticMarkup(createElement(SouvenirCatalog, { products: [], query: { invalid: false } }));
  expect(html).toContain('مجموعهٔ نخست در حال آماده‌سازی است');
  expect(html).not.toContain('name="destination"'); expect(html).not.toContain('name="category"');
  expect(html).toContain('هنوز محصولی برای فروش منتشر نشده است');
});
it('renders a recoverable invalid filter state', () => {
  expect(renderToStaticMarkup(createElement(SouvenirCatalog, { products: [], query: { invalid: true } }))).toContain('فیلتر معتبر نیست');
});
it('keeps filter choices and total on an empty out-of-range paged result',()=>{
 const html=renderToStaticMarkup(createElement(SouvenirCatalog,{products:[],query:{invalid:false},facets:{categories:[['craft','صنایع دستی']],destinations:[['kerman','کرمان']]},pageResult:{total:55,page:4,pageCount:3,invalid:false,ratingStatus:'ready'}}));
 expect(html).toContain('۵۵ محصول منتشرشده');expect(html).toContain('name="destination"');expect(html).toContain('بازگشت به صفحهٔ اول');expect(html).not.toContain('مجموعهٔ نخست در حال آماده‌سازی است');
});
