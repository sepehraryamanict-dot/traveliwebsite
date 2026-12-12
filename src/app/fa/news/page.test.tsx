import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { encodeTravelNews } from '../../../modules/content/domain/travel-news';
import News from './page';

const { publishedContent } = vi.hoisted(() => ({ publishedContent: vi.fn() }));
vi.mock('../../../modules/content/infrastructure/published', () => ({ publishedContent }));

function news(slug: string, title: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ body: 'متن خبر', ...fields })) form.set(key, value);
  return { id: slug, slug, title, body: encodeTravelNews(form), kind: 'news', locale: 'fa', publishedAt: new Date('2026-12-09'), state: 'Published', version: 1 };
}

describe('travel news sections', () => {
  beforeAll(() => {
    vi.stubGlobal('React', React);
    const notice = { source: 'سازمان', sourceUrl: 'https://example.test/news', impact: 'زمان حرکت تغییر می‌کند.' };
    publishedContent.mockResolvedValue([
      news('lead', 'خبر شاخص', { placement: 'lead', destination: 'کاشان', category: 'مقصدها' }),
      news('selected', 'خبر منتخب', { placement: 'selected' }),
      news('active', 'خبر با مهلت', { ...notice, expires: '2099-12-09' }),
      news('expired', 'خبر قدیمی', { ...notice, expires: '2000-12-09' }),
      ...Array.from({ length: 8 }, (_, i) => news('archive-' + i, 'خبر بایگانی ' + i)),
    ]);
  });
  afterAll(() => vi.unstubAllGlobals());

  it('shows featured cards and active notices on the landing page', async () => {
    const html = renderToStaticMarkup(await News({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('data-variant="lead"');
    expect(html).toContain('data-variant="selected"');
    expect(html).toContain('زمان حرکت تغییر می‌کند.');
    expect(html).toContain('صفحه بعد');
  });

  it('includes the lead in the archive and retains expired notices in the notices view', async () => {
    const archive = renderToStaticMarkup(await News({ searchParams: Promise.resolve({ view: 'archive' }) }));
    expect(archive).toContain('/fa/news/lead');
    expect(archive).not.toContain('data-variant="lead"');
    const notices = renderToStaticMarkup(await News({ searchParams: Promise.resolve({ view: 'notices' }) }));
    expect(notices).toContain('پایان‌یافته');
    expect(notices).toContain('/fa/news/expired');
    expect(notices).not.toContain('/fa/news/lead');
  });

  it('includes the lead in search results and preserves the archive filter', async () => {
    const html = renderToStaticMarkup(await News({ searchParams: Promise.resolve({ view: 'archive', category: 'مقصدها', q: 'كاشان' }) }));
    expect(html).toContain('/fa/news/lead');
    expect(html).toContain('name="view" value="archive"');
    expect(html).not.toContain('/fa/news/selected');
  });
});

