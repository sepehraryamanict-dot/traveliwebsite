import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn() }),
}));
import { expect, it, vi } from 'vitest';
import Landing from '../../app/[locale]/page';
import { readFileSync } from 'node:fs';
vi.mock('../../modules/content/infrastructure/published', () => ({ publishedContent: async () => [] }));
vi.mock('../../modules/content/home-card-copy', () => ({ loadHomeCardCopy: async () => [] }));
vi.mock('../../modules/gallery/service', () => ({ galleryItems: async () => [] }));
it('gives the hero functional discovery/gallery actions and three real store gateways', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  expect(html).toContain('href="#discover-traveli"');
  const hero = html.slice(html.indexOf('<section class="home-hero"'), html.indexOf('</section>'));
  expect(hero).not.toContain('home-hero-preferences');
  expect(html.indexOf('class="home-hero-preferences"')).toBeGreaterThan(html.indexOf('id="discover-traveli"'));
  expect(html).toContain('href="/en/coming-soon"');
  expect(html).toContain('aria-pressed="false"');
  expect(hero).not.toContain('ساخته‌شده با هوش مصنوعی');
  for (const href of ['/fa/gallery', '/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs']) expect(html).toContain(`href="${href}"`);
  expect(html).toContain('تصویر مفهومی');
});
it('renders the owner ordered six sections after the six shortcuts', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  const sections = [...html.matchAll(/<section[^>]*aria-labelledby="(home-store-[^"]+)"/g)].map(match => match[1]);
  expect(sections).toEqual(['home-store-gear', 'home-store-stays', 'home-store-souvenirs', 'home-store-tours', 'home-store-gallery', 'home-store-jeweli']);
  expect((html.match(/class="home-shortcut home-shortcut--/g)??[])).toHaveLength(6);
  expect(html.indexOf('aria-label="میانبرهای تراولی"')).toBeGreaterThan(html.indexOf('id="discover-traveli"'));
  expect(html.indexOf('aria-label="میانبرهای تراولی"')).toBeLessThan(html.indexOf('class="home-store-sections"'));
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
it('preserves the approved hero orientation and aligns hero content to the right', () => {
 const css=readFileSync('src/app/home.css','utf8');
 expect(css).toContain('.traveli-home .home-hero-photo { transform: none; }');
 expect(css).toContain('.traveli-home .home-hero-copy { text-align: right; }');
});

it('links all nineteen album covers to a distinct category in the gallery catalog', async () => {
  const html = renderToStaticMarkup(await Landing({ params: Promise.resolve({ locale: 'fa' }) }));
  const links = [...html.matchAll(/href="\/fa\/gallery\?category=([a-z-]+)#gallery-catalog"/g)];
  expect(links).toHaveLength(19);
  expect(new Set(links.map(match => match[1])).size).toBe(19);
});
