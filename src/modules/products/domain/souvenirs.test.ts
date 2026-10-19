import { expect, it } from 'vitest';
import { parseSouvenirQuery, filterSouvenirs } from './souvenirs';
import type { PublicProduct } from './types';
it('validates both souvenir filters without accepting repeated or unsafe values', () => {
  expect(parseSouvenirQuery({ category: 'food', destination: 'kerman' })).toEqual({ category: 'food', destination: 'kerman', invalid: false });
  expect(parseSouvenirQuery({ destination: ['kerman', 'yazd'] }).invalid).toBe(true);
  expect(parseSouvenirQuery({ destination: '../admin' }).invalid).toBe(true);
});
it('intersects destination and category and never returns another storefront', () => {
  const products = [
    { id: 'one', storefront: 'SOUVENIR_SHOP', categorySlug: 'food', souvenir: { destinationSlug: 'kerman' } },
    { id: 'two', storefront: 'SOUVENIR_SHOP', categorySlug: 'art', souvenir: { destinationSlug: 'kerman' } },
    { id: 'three', storefront: 'JEWELI', categorySlug: 'food' },
  ] as PublicProduct[];
  expect(filterSouvenirs(products, parseSouvenirQuery({ category: 'food', destination: 'kerman' })).map(p => p.id)).toEqual(['one']);
  expect(filterSouvenirs(products, { invalid: true })).toEqual([]);
});
