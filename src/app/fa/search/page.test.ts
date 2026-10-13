import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks = vi.hoisted(() => ({ documents: vi.fn(), log: vi.fn() }));
vi.mock('../../../modules/search/local-provider', () => ({ publicSearchProvider: { documents: mocks.documents } }));
vi.mock('../../../lib/observability/logging', () => ({ logEvent: mocks.log, correlationId: () => 'search-test' }));
import Page, { metadata } from './page';
beforeEach(() => { vi.clearAllMocks(); mocks.documents.mockResolvedValue([]); });
test('empty and invalid input show controlled states without loading any documents', async () => {
  expect(renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))).toContain('برای شروع');
  expect(renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: ['سفر', 'کمپ'] }) }))).toContain('عبارت یا فیلتر جست‌وجو معتبر نیست');
  expect(mocks.documents).not.toHaveBeenCalled();
});
test('result title and snippets render as escaped text and metadata remains noindex', async () => {
  mocks.documents.mockResolvedValue([{ id: 'a', kind: 'news', title: 'خبر <script>alert(1)</script>', text: 'سفر <img src=x onerror=alert(1)>', href: '/fa/news/story' }]);
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: 'سفر' }) }));
  expect(html).toContain('href="/fa/news/story"'); expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<img src=x'); expect(html).not.toContain('<script>alert');
  expect(metadata.robots).toEqual({ index: false, follow: false });
});
test('provider failure shows a safe error instead of empty results or database secrets', async () => {
  mocks.documents.mockRejectedValue(new Error('postgresql://hidden-secret'));
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: 'سفر' }) }));
  expect(html).toContain('جست‌وجو موقتاً در دسترس نیست'); expect(html).not.toContain('hidden-secret');
  expect(JSON.stringify(mocks.log.mock.calls)).not.toContain('hidden-secret');
});
test('page links retain filters and out of range pages offer the first page', async () => {
  mocks.documents.mockResolvedValue(Array.from({ length: 13 }, (_, id) => ({ id: String(id), kind: 'jeweli', title: 'حلقه سفر', text: 'نمونه عمومی', href: `/fa/jeweli/item-${id}` })));
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: 'سفر', type: 'jeweli', sort: 'newest', page: '3' }) }));
  expect(html).toContain('بازگشت به صفحهٔ اول'); expect(html).toContain('type=jeweli'); expect(html).toContain('sort=newest'); expect(html).toContain('page=1');
});
