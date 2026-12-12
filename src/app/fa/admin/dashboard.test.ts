import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const mocks = vi.hoisted(() => ({ role: vi.fn(), content: vi.fn(), product: vi.fn(), accommodation: vi.fn(), gallery: vi.fn(), redirect: vi.fn() }));
vi.mock('../../../lib/auth/guards', () => ({ requireRole: mocks.role }));
vi.mock('../../../lib/db', () => ({ db: { galleryItem:{count:mocks.gallery},destination:{count:async()=>0},content: { count: mocks.content }, product: { count: mocks.product }, accommodation: { count: mocks.accommodation } } }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
import Dashboard, { metadata } from './page';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.role.mockResolvedValue({ id: 'admin' });
  mocks.content.mockResolvedValue(0);
  mocks.product.mockResolvedValue(0);
  mocks.accommodation.mockResolvedValue(0);
  mocks.gallery.mockResolvedValue(0);
});
test('anonymous visitors are sent to login before any statistics query', async () => {
  mocks.role.mockRejectedValue(new Error('AUTH_REQUIRED'));
  mocks.redirect.mockImplementation(() => { throw new Error('LOGIN_REDIRECT'); });
  await expect(Dashboard()).rejects.toThrow('LOGIN_REDIRECT');
  expect(mocks.redirect).toHaveBeenCalledWith('/fa/login');
  expect(mocks.content).not.toHaveBeenCalled();
  expect(mocks.product).not.toHaveBeenCalled();
});
test('members see a controlled denial without querying unpublished records', async () => {
  mocks.role.mockRejectedValue(new Error('FORBIDDEN'));
  expect(renderToStaticMarkup(await Dashboard())).toContain('دسترسی مجاز نیست');
  expect(mocks.content).not.toHaveBeenCalled();
  expect(mocks.product).not.toHaveBeenCalled();
});
test('admin dashboard uses live publication pointers independently of draft state', async () => {
  mocks.content.mockResolvedValueOnce(7).mockResolvedValueOnce(3);
  mocks.product.mockResolvedValueOnce(5).mockResolvedValueOnce(2).mockResolvedValueOnce(4).mockResolvedValueOnce(1);
  const html = renderToStaticMarkup(await Dashboard());
  expect(mocks.role).toHaveBeenCalledWith('Admin');
  expect(mocks.content).toHaveBeenNthCalledWith(2, { where: { locale: 'fa', publishedTitle: { not: null } } });
  expect(mocks.product).toHaveBeenNthCalledWith(2, { where: { storefront: 'JEWELI', publishedRevisionId: { not: null } } });
  expect(mocks.product).toHaveBeenNthCalledWith(4, { where: { storefront: 'TRAVEL_SHOP', publishedRevisionId: { not: null } } });
  for (const label of ['پیشخوان مدیریت', 'محتوای فارسی', 'جوولی', 'تجهیزات سفر', '۷', '۳', '۵', '۲', '۴', '۱']) expect(html).toContain(label);
  for (const href of ['/fa/admin/content', '/fa/admin/products?storefront=JEWELI', '/fa/admin/products?storefront=TRAVEL_SHOP']) expect(html).toContain(href);
  expect(html).toContain('/fa/admin/stays');
  expect(html).toContain('/fa/admin/gallery');
  expect(html).toContain('مدیریت کاتالوگ عکاسی');
});
test('empty database is represented by zero counts and private metadata', async () => {
  const html = renderToStaticMarkup(await Dashboard());
  expect(html).toContain('۰');
  expect(metadata.robots).toEqual({ index: false, follow: false });
});
test('unexpected database failures are not disguised as empty statistics', async () => {
  mocks.content.mockRejectedValue(new Error('DB_DOWN'));
  await expect(Dashboard()).rejects.toThrow('DB_DOWN');
});
