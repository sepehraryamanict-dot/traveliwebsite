import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import Landing from '../../app/[locale]/page';
import { readFileSync } from 'node:fs';
vi.mock('../../modules/content/infrastructure/published', () => ({ publishedContent: async () => [] }));
vi.mock('../../modules/gallery/service', () => ({ galleryItems: async () => [] }));
it('gives the hero functional discovery/gallery actions and three real store gateways', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  expect(html).toContain('href="#discover-traveli"');
  for (const href of ['/fa/gallery', '/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs']) expect(html).toContain(`href="${href}"`);
  expect(html).toContain('تصویر مفهومی');
});
it('renders six named destination sections with tours before stays and Jeweli', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  const sections = [...html.matchAll(/<section[^>]*aria-labelledby="(home-store-[^"]+)"/g)].map(match => match[1]);
  expect(sections).toEqual(['home-store-gear', 'home-store-souvenirs', 'home-store-gallery', 'home-store-tours', 'home-store-stays', 'home-store-jeweli']);
  expect(html).not.toContain('home-shop-card');
});
it('keeps home store sections in the shared Traveli palette', () => {
  const css = readFileSync('src/app/home.css', 'utf8');
  expect(css).toContain('--store-accent: #5ee6ed');
  expect(css).not.toMatch(/\.home-store-(gear|souvenirs|jeweli)\s*\{[^}]*--store-accent:/);
});
it('adds a scoped pink highlight without recoloring the store surfaces', () => {
  const css = readFileSync('src/app/home.css', 'utf8');
  expect(css).toContain('--home-highlight: #ffd4e8');
  expect(css).toContain('.traveli-home .home-store-symbol');
});
it('mirrors only the home hero photograph and aligns hero content to the right', () => {
 const css=readFileSync('src/app/home.css','utf8');
 expect(css).toContain('.traveli-home .home-hero-photo { transform: scaleX(-1); }');
 expect(css).toContain('.traveli-home .home-hero-copy { text-align: right; }');
});
