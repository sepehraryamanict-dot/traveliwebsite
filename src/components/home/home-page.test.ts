import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import Landing from '../../app/[locale]/page';
vi.mock('../../modules/content/infrastructure/published', () => ({ publishedContent: async () => [] }));
vi.mock('../../modules/gallery/service', () => ({ galleryItems: async () => [] }));
it('gives the hero functional discovery/gallery actions and three real store gateways', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  expect(html).toContain('href="#discover-traveli"');
  for (const href of ['/fa/gallery', '/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs']) expect(html).toContain(`href="${href}"`);
  expect(html).toContain('تصویر مفهومی');
});
