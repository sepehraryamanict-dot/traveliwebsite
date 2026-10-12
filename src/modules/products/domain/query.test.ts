import { expect, test } from 'vitest';
import { parseCatalogQuery } from './validation';
test('catalog facets accept one valid category and cannot change storefront or publication scope', () => {
  expect(parseCatalogQuery({ category: 'rings', storefront: 'TRAVEL_SHOP', state: 'Draft' })).toEqual({ category: 'rings', invalid: false });
  expect(parseCatalogQuery({})).toEqual({ invalid: false });
  expect(parseCatalogQuery({ category: ['rings', 'camping'] })).toEqual({ invalid: true });
  expect(parseCatalogQuery({ category: '../private' })).toEqual({ invalid: true });
  expect(parseCatalogQuery({ category: '' })).toEqual({ invalid: true });
});
