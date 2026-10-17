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
