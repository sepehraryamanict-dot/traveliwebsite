import { expect, test, vi } from 'vitest';
vi.mock('../modules/destinations/infrastructure/published',()=>({readDestinationIndex:async()=>[{href:'/fa/destinations/published-city',publishedAt:new Date()}]}));
vi.mock('../modules/collections/infrastructure/published',()=>({publishedCollections:async()=>[{slug:'approved-collection',publishedAt:new Date()}]}));
vi.mock('../modules/content/infrastructure/published', () => ({ publishedContent: async () => [
  { kind: 'page', slug: 'about-eli', publishedAt: new Date() },
  { kind: 'page', slug: 'unknown', publishedAt: new Date() },
  { kind: 'news', slug: 'sample-news', publishedAt: new Date() },
] }));
vi.mock('../modules/products/infrastructure/published', () => ({ publishedProducts: async () => [] }));
vi.mock('../modules/narrative/infrastructure/published',()=>({readPublishedNarratives:async()=>[]}));
vi.mock('../modules/accommodations/infrastructure/published',()=>({publishedStaySitemapEntries:async()=>[{publishedSlug:'published-stay',publishedAt:new Date()}]}));
import sitemap from './sitemap';
test('sitemap uses canonical reserved page paths and excludes unknown/unpublished page slots', async () => {
  const paths = (await sitemap()).map(entry => new URL(entry.url).pathname);
  expect(paths).toContain('/fa/about-eli'); expect(paths).toContain('/fa/news/sample-news'); expect(paths).toContain('/fa/souvenirs');
  expect(paths).not.toContain('/fa/page/about-eli'); expect(paths).not.toContain('/fa/page/unknown'); expect(paths).not.toContain('/fa/contact'); expect(paths).not.toContain('/fa/journeys'); expect(paths).not.toContain('/fa/experiences');
  expect(paths).toContain('/fa/stays'); expect(paths).toContain('/fa/stays/published-stay');
  expect(paths).toContain('/fa/destinations');expect(paths).toContain('/fa/destinations/published-city');
  expect(paths).toContain('/fa/jeweli/collections');expect(paths).toContain('/fa/jeweli/collections/approved-collection');
});
