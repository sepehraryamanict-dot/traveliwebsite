import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks = vi.hoisted(() => ({ detail: vi.fn() }));
vi.mock('../../../components/products/product-detail', () => ({ detailProduct: mocks.detail, ProductDetail: ({ children }: { children: import('react').ReactNode }) => children }));
vi.mock('../../../components/commerce/purchase-control', () => ({ PurchaseControl: async () => null }));
vi.mock('../../../components/ratings/product-editorial', () => ({ ProductEditorial: async () => null }));
vi.mock('../../../components/products/related-retail-products', () => ({ RelatedRetailProducts: async () => null }));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); } }));
import Detail from './[slug]/page';
it('does not expose missing or unpublished detail', async () => {
  mocks.detail.mockResolvedValue(null);
  await expect(Detail({ params: Promise.resolve({ slug: 'private' }) })).rejects.toThrow('NOT_FOUND');
  expect(mocks.detail).toHaveBeenCalledWith('SOUVENIR_SHOP', 'private');
});
it('renders provenance, food labels and the explicit unverified status', async () => {
  mocks.detail.mockResolvedValue({ id: 'test', souvenir: { kind: 'FOOD', destinationSlug: 'kerman', destinationName: 'کرمان', maker: 'سازنده آزمایشی', originStory: 'روایت مبدأ', productionMethod: 'روش آزمایشی', authenticityStatus: 'UNVERIFIED', food: { ingredients: 'خرما', allergens: 'کنجد', netWeight: '۱۰۰ گرم', bestBeforeOrShelfLife: 'شش ماه' } } });
  const html = renderToStaticMarkup(await Detail({ params: Promise.resolve({ slug: 'test' }) }));
  for (const text of ['سازنده آزمایشی', 'هنوز تأیید نشده', 'مواد حساسیت‌زا', 'کنجد', 'شش ماه']) expect(html).toContain(text);
});
