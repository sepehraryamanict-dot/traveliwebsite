import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks = vi.hoisted(() => ({ find: vi.fn(), log: vi.fn() }));
vi.mock('../../lib/db', () => ({ db: { $queryRaw:async()=>[{available:false}],content: { findUnique: mocks.find } } }));
vi.mock('../../lib/observability/logging', () => ({ logEvent: mocks.log, correlationId: () => 'page-test' }));
import { SitePage, sitePageMetadata } from './site-page';
beforeEach(() => { vi.clearAllMocks(); mocks.find.mockResolvedValue(null); });
test('contact settings become actionable links, not visible configuration text, with a purchase support anchor',async()=>{
 mocks.find.mockResolvedValue({id:'contact',publishedTitle:'ارتباط',publishedBody:'متن ارتباط\nTelegram: https://t.me/updated\nYouTube:\nEmail: help@example.test',publishedAt:new Date(),publishedRevision:2});
 const html=renderToStaticMarkup(await SitePage({slug:'contact'}));
 expect(html).toContain('href="https://t.me/updated"');expect(html).toContain('href="mailto:help@example.test"');
 expect(html).toContain('id="purchase-support"');expect(html).not.toContain('Telegram:');expect(html).not.toContain('YouTube:');
});
test('unpublished page stays noindex while exposing the owner approved email link', async () => {
  const html = renderToStaticMarkup(await SitePage({ slug: 'contact' }));
  expect(html).toContain('به‌زودی منتشر می‌شود'); expect(html).toContain('href="mailto:eli.traveli.acc@gmail.com"');
  expect((await sitePageMetadata('contact')).robots).toEqual({ index: false, follow: false });
});
test('published copy, not current draft, supplies visible content and metadata as escaped text', async () => {
  mocks.find.mockResolvedValue({ id: 'a', title: 'PRIVATE_DRAFT', body: 'PRIVATE_BODY', publishedTitle: 'درباره منتشرشده', publishedBody: '<script>متن عمومی</script>', publishedAt: new Date(), publishedRevision: 4 });
  const html = renderToStaticMarkup(await SitePage({ slug: 'about-eli' }));
  expect(html).toContain('درباره منتشرشده'); expect(html).toContain('&lt;script&gt;'); expect(html).not.toContain('<script>متن'); expect(html).not.toContain('PRIVATE');
  const metadata = await sitePageMetadata('about-eli'); expect(metadata.title).toContain('درباره منتشرشده'); expect(metadata.robots).toEqual({ index: true, follow: true });
  expect(mocks.find).toHaveBeenCalledWith({ where: { locale_kind_slug: { locale: 'fa', kind: 'page', slug: 'about-eli' } }, select: { id: true, publishedTitle: true, publishedBody: true, publishedAt: true, publishedRevision: true } });
});
test('incomplete or archived publication does not expose a draft or indexable metadata', async () => {
  mocks.find.mockResolvedValue({ id: 'a', publishedTitle: 'ARCHIVED_SECRET_TITLE', publishedBody: null, publishedAt: null, publishedRevision: null });
  expect(renderToStaticMarkup(await SitePage({ slug: 'contact' }))).not.toContain('ARCHIVED_SECRET_TITLE');
  expect((await sitePageMetadata('contact')).robots).toEqual({ index: false, follow: false });
});
test('database failure is controlled without exposing error details', async () => {
  mocks.find.mockRejectedValue(new Error('postgresql://private-password'));
  const html = renderToStaticMarkup(await SitePage({ slug: 'contact' }));
  expect(html).toContain('موقتاً در دسترس نیست'); expect(html).not.toContain('private-password');
  expect((await sitePageMetadata('contact')).robots).toEqual({ index: false, follow: false });
  expect(JSON.stringify(mocks.log.mock.calls)).not.toContain('private-password');
});
