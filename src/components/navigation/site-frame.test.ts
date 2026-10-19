import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ pathname: '/fa' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
import { SiteFrame } from './site-frame';

it.each([
  ['/fa/jeweli', 'JEWELI'],
  ['/fa/jeweli/sample-ring', 'JEWELI'],
  ['/fa/travel-shop', 'TRAVEL_SHOP'],
  ['/fa/souvenirs/test', 'SOUVENIR_SHOP'],
])('uses a local storefront shell at %s without replacing shared account/cart URLs', (pathname, identity) => {
  route.pathname = pathname;
  const html = renderToStaticMarkup(createElement(SiteFrame, null, createElement('main', { id: 'main' }, 'catalog')));
  expect(html).toContain(`data-storefront="${identity}"`);
  expect(html).toContain('بازگشت به تراولی');
  expect(html).toContain('href="/fa/cart"');
  expect(html).toContain('href="/fa/account"');
  expect(html).toContain('href="/en/coming-soon"');
  expect(html).not.toContain('aria-label="ناوبری اصلی"');
  expect(html).toContain('id="main"');
});
it.each(['/fa', '/fa/cart', '/fa/account', '/fa/admin/products', '/fa/jeweli-other'])('preserves the main site shell outside storefront boundaries: %s', pathname => {
  route.pathname = pathname;
  const html = renderToStaticMarkup(createElement(SiteFrame, null, 'main content'));
  expect(html).not.toContain('data-storefront');
  expect(html).toContain('aria-label="ناوبری اصلی"');
});
