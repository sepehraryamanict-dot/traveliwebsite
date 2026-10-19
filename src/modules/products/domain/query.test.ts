import { expect, test } from 'vitest';
import { parseCatalogQuery, parseAdminProductQuery } from './validation';
test('catalog facets accept one valid category and cannot change storefront or publication scope', () => {
  expect(parseCatalogQuery({ category: 'rings', storefront: 'TRAVEL_SHOP', state: 'Draft' })).toEqual({ category: 'rings', invalid: false });
  expect(parseCatalogQuery({})).toEqual({ invalid: false });
  expect(parseCatalogQuery({ category: ['rings', 'camping'] })).toEqual({ invalid: true });
  expect(parseCatalogQuery({ category: '../private' })).toEqual({ invalid: true });
  expect(parseCatalogQuery({ category: '' })).toEqual({ invalid: true });
});
test('manager filters permit scoped store/category values and reject repeated or invalid input', () => {
  expect(parseAdminProductQuery({ storefront: 'SOUVENIR_SHOP', categoryId: 'souvenir-handcrafts' })).toEqual({ storefront: 'SOUVENIR_SHOP', categoryId: 'souvenir-handcrafts', invalid: false });
  expect(parseAdminProductQuery({ storefront: 'JEWELI', categoryId: 'jeweli-rings' })).toEqual({ storefront: 'JEWELI', categoryId: 'jeweli-rings', invalid: false });
  expect(parseAdminProductQuery({ storefront: '', categoryId: '' })).toEqual({ invalid: false });
  expect(parseAdminProductQuery({ storefront: ['JEWELI', 'TRAVEL_SHOP'] })).toEqual({ invalid: true });
  expect(parseAdminProductQuery({ categoryId: '../private' })).toEqual({ invalid: true });
});
