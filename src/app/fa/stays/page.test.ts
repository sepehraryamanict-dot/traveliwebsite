import { expect, it, vi } from 'vitest';
vi.mock('../../../components/ratings/service-reviews',()=>({ServiceReviews:async()=>null}));
vi.mock('../../../modules/accommodations/infrastructure/published', () => ({ readPublishedStays: async () => ({ items: [], total: 0, page: 1, pageSize: 12 }), readPublishedStay: async () => null }));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); } }));
import { generateMetadata } from './page';
import Detail from './[slug]/page';
it('filtered accommodation pages are noindex with a canonical base URL', async () => {
  expect(await generateMetadata({ searchParams: Promise.resolve({ type: 'HOTEL' }) })).toMatchObject({ robots: { index: false }, alternates: { canonical: 'http://localhost:3000/fa/stays' } });
  expect(await generateMetadata({ searchParams: Promise.resolve({}) })).toMatchObject({ robots: { index: true } });
});
it('unknown or unpublished accommodation details return notFound', async () => {
  await expect(Detail({ params: Promise.resolve({ slug: 'unpublished' }) })).rejects.toThrow('NOT_FOUND');
});
