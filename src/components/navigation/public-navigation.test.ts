import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ pathname: '/fa' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
import { PublicNavigation } from './public-navigation';
it('places home secondary links before utilities in the left group but keeps internal primary links', () => {
 route.pathname='/fa';
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 const left=html.slice(html.indexOf('class="public-home-left"'));
 expect(left).toContain('href="/fa/gallery"');
 expect(left.indexOf('href="/fa/gallery"')).toBeLessThan(left.indexOf('href="/fa/plans"'));
 expect(left.indexOf('href="/fa/plans"')).toBeLessThan(left.indexOf('aria-label="جست‌وجو"'));
 route.pathname='/fa/tours';
 const internal=renderToStaticMarkup(createElement(PublicNavigation));
 expect(internal).not.toContain('public-home-left');
 expect(internal.slice(internal.indexOf('id="public-navigation-links"'),internal.indexOf('class="public-utilities"'))).toContain('href="/fa/gallery"');
 route.pathname='/fa';
});
it('exposes tours as a dedicated group with four working filters',()=>{
 const html=renderToStaticMarkup(createElement(PublicNavigation));expect(html).toMatch(/aria-controls="nav-tours"/);
 for(const category of ['nature','domestic','international','festival-event'])expect(html).toContain('href="/fa/tours?category='+category+'"');
});
it('exposes a dedicated accommodation menu and all five valid category links', () => {
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 expect(html).toMatch(/<button[^>]*aria-controls="nav-stays"/);
 for(const path of ['/fa/stays','/fa/stays?type=HOTEL','/fa/stays?type=BOUTIQUE_HOTEL','/fa/stays?type=ECO_LODGE','/fa/stays?type=VILLA','/fa/stays?type=CAMP']) expect(html).toContain('href="'+path+'"');
});
it('groups discovery and independent shops as keyboard disclosure controls while retaining shared services', () => {
  const html = renderToStaticMarkup(createElement(PublicNavigation));
  expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="nav-discover"/);
  expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="nav-shops"/);
  for (const href of ['/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs', '/fa/news', '/fa/tours', '/fa/journeys', '/fa/experiences', '/fa/gallery', '/fa/plans', '/fa/search', '/fa/account', '/fa/cart', '/en/coming-soon']) expect(html).toContain(`href="${href}"`);
});
it('uses the merged hero header only on home', () => {
  route.pathname='/fa';
  expect(renderToStaticMarkup(createElement(PublicNavigation))).toContain('public-header--home');
  expect(renderToStaticMarkup(createElement(PublicNavigation))).toContain('home-brand-tagline');
  route.pathname='/fa/gallery';
  expect(renderToStaticMarkup(createElement(PublicNavigation))).not.toContain('public-header--home');
  route.pathname='/fa';
});
it('exposes Discover Traveli as a disclosure with real introduction and contact links', () => {
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 expect(html).toMatch(/<button[^>]*aria-controls="nav-traveli"/);
 for(const path of ['/fa/about','/fa/about-eli','/fa/contact']) expect(html).toContain('href="'+path+'"');
 expect(html).toContain('کشف تراولی');
});
it('places shops before gallery in the primary navigation', () => {
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 const nav=html.slice(html.indexOf('id="public-navigation-links"'));
 expect(nav.indexOf('aria-controls="nav-shops"')).toBeLessThan(nav.indexOf('href="/fa/gallery"'));
});
