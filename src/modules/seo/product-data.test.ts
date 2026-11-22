import { expect, test } from 'vitest';
import { catalogStructuredData, formatProductPrice, productStructuredData } from './product-data';
import { pageMetadata } from './metadata';
import { routePolicy } from './route-policy';
import type { PublicProduct } from '../products/domain/types';
export const fixture: PublicProduct = { id: 'sample', sku: 'TEST', storefront: 'JEWELI', categoryId: 'rings', categorySlug: 'rings', categoryName: 'حلقه‌ها', title: '</script><script>alert(1)</script>', body: 'نمونه', slug: 'safe-ring', specifications: [], currency: 'IRR', seedOnly: false, publishedAt: new Date('2026-10-12') };
test('catalog schema escapes markup and links only the supplied public projections', () => {
  const text = catalogStructuredData([fixture], 'https://example.test');
  expect(text).not.toContain('</script>');
  const schema = JSON.parse(text);
  expect(schema['@type']).toBe('ItemList');
  expect(schema.itemListElement[0].url).toBe('https://example.test/fa/jeweli/safe-ring');
});
test('price formatting keeps integer precision and does not invent absent prices', () => {
  expect(formatProductPrice(undefined, 'IRR')).toBeNull();
  expect(formatProductPrice('9223372036854775807', 'IRR')).toBe('۹۲۲٬۳۳۷٬۲۰۳٬۶۸۵٬۴۷۷٬۵۸۰٫۷ تومان');
  expect(formatProductPrice('100', 'IRR')).toBe('۱۰ تومان');
  expect(formatProductPrice('11', 'IRR')).toBe('۱٫۱ تومان');
  expect(formatProductPrice('1', 'IRR')).toBe('۰٫۱ تومان');
  expect(formatProductPrice('0', 'IRR')).toBe('۰ تومان');
  expect(formatProductPrice('-11', 'IRR')).toBe('−۱٫۱ تومان');
  expect(formatProductPrice('100', 'USD')).toBe('۱۰۰ USD');
});
test('facets use the base canonical and noindex while existing defaults remain indexable', () => {
  expect(pageMetadata('/fa/jeweli', 'جوولی', { filtered: true }).robots).toEqual({ index: false, follow: false });
  expect(pageMetadata('/fa/jeweli', 'جوولی').robots).toEqual({ index: true, follow: true });
});
test('catalog policy identifies storefront listings', () => {
  expect(routePolicy('/fa/jeweli', 'https://example.test').schema).toBe('ItemList');
  expect(routePolicy('/fa/travel-shop', 'https://example.test').schema).toBe('ItemList');
});
test('product schema escapes input and omits unavailable imagery and commercial claims', () => {
  const text = productStructuredData(fixture, 'https://example.test');
  expect(text).not.toContain('</script>');
  const schema = JSON.parse(text);
  expect(schema['@type']).toBe('Product');
  expect(schema.url).toBe('https://example.test/fa/jeweli/safe-ring');
  expect(schema.offers).toBeUndefined(); expect(schema.aggregateRating).toBeUndefined();
  expect(schema.image).toBeUndefined(); expect(schema.price).toBeUndefined();
  expect(JSON.parse(productStructuredData({ ...fixture, mediaUrl: '/api/catalog/sample/media' }, 'https://example.test')).image).toBe('https://example.test/api/catalog/sample/media');
});
