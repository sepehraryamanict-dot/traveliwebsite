import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ProductDetail } from './product-detail';
import type { PublicProduct } from '../../modules/products/domain/types';
it('keeps storefront-specific provenance inside the main product landmark', () => {
  const product: PublicProduct = { id: 'test', storefront: 'SOUVENIR_SHOP', sku: 'TEST', categoryId: 'food', categorySlug: 'food', categoryName: 'خوراکی', slug: 'sample', title: 'آزمایش', body: 'شرح', currency: 'IRR', seedOnly: true, specifications: [], publishedAt: new Date() };
  const html = renderToStaticMarkup(createElement(ProductDetail, { product }, createElement('section', null, 'provenance-test')));
  expect(html.match(/<main[\s\S]*?<\/main>/)?.[0]).toContain('provenance-test');
});
it('renders a separately supplied live reviews slot without changing editorial product data',()=>{
 const product:PublicProduct={id:'test-reviews',storefront:'TRAVEL_SHOP',sku:'TEST',categoryId:'camp',categorySlug:'camp',categoryName:'تجهیزات',slug:'sample',title:'آزمایش',body:'شرح',currency:'IRR',seedOnly:true,specifications:[],publishedAt:new Date()};
 const html=renderToStaticMarkup(createElement(ProductDetail,{product,reviews:createElement('section',null,'live-review-slot')}));
 expect(html.match(/<main[\s\S]*?<\/main>/)?.[0]).toContain('live-review-slot');
});
