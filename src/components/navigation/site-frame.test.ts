import { createElement,type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ pathname: '/fa' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
import { SiteFrame as Frame,StorefrontHeader } from './site-frame';
import {storefrontAt} from './storefront-brand';
import {catalogTaxonomy} from '../../modules/products/domain/taxonomy';
// The Jeweli/Travel Shop server layouts now supply their persisted header slots.
function SiteFrame({children}:{children?:ReactNode}){const store=storefrontAt(route.pathname);return createElement(Frame,null,store&&store!=='SOUVENIR_SHOP'?createElement(StorefrontHeader,{storefront:store,categories:catalogTaxonomy.filter(row=>row.storefront===store)}):null,children);}
it('shows complete independent shop navigation and real child filters',()=>{
 route.pathname='/fa/travel-shop';
 const gear=renderToStaticMarkup(createElement(SiteFrame,null,'catalog'));
 for(const slug of ['hiking','camping','yoga-sports','water-sports','gadgets-tools','gaiters','boats','tents']) expect(gear).toContain('href="/fa/travel-shop?category='+slug+'"');
 expect(gear).toContain('aria-label="زیرگروه‌های کوهنوردی و پیمایش"');
 route.pathname='/fa/jeweli';const jeweli=renderToStaticMarkup(createElement(SiteFrame,null,'catalog'));
 for(const slug of ['necklaces','earrings','bracelets','rings','other'])expect(jeweli).toContain('href="/fa/jeweli?category='+slug+'"');
 expect(jeweli).toContain('href="/fa/jeweli/collections"');expect(jeweli).not.toContain('?category=collections');
});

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
