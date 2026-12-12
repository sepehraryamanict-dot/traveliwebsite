import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
const route = vi.hoisted(() => ({ pathname: '/fa' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
import { PublicNavigation } from './public-navigation';
beforeEach(()=>{route.pathname='/fa';});
it('renders one fixed-aspect decorative crest with an independently overlaid brand and tagline only on home',()=>{
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 const brand=html.slice(html.indexOf('class="public-wordmark"'),html.indexOf('</a>'));
 expect((brand.match(/class="home-brand-crest"/g)??[])).toHaveLength(1);
 expect(brand).toContain('viewBox="0 0 280 76"');
 expect(brand).toContain('preserveAspectRatio="xMidYMin meet"');
 expect(brand).toMatch(/<svg[^>]*aria-hidden="true"/);
 expect(brand).toContain('traveli-brand-logo');expect(brand).toContain('home-brand-tagline');
 route.pathname='/fa/tours';expect(renderToStaticMarkup(createElement(PublicNavigation))).not.toContain('home-brand-crest');
});
it('keeps search, account and cart together while letting the home hero render the language link',()=>{
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 expect(html).toContain('aria-label="خدمات کاربری"');
 const leftStart=html.indexOf('class="public-home-left"');
 const leftEnd=html.indexOf('</nav></div>',leftStart);
 expect(leftEnd).toBeGreaterThan(leftStart);
 const left=html.slice(leftStart,leftEnd);
 expect(left).toContain('aria-controls="nav-destinations-desktop"');
 expect(left).toContain('href="/fa/plans"');
 expect(left).toContain('aria-label="خدمات کاربری"');
 expect((html.match(/aria-label="خدمات کاربری"/g)??[])).toHaveLength(1);
 expect(html).not.toContain('class="public-destination-shortcut"');
 const utilities=html.slice(html.indexOf('aria-label="خدمات کاربری"'),html.indexOf('</nav>',html.indexOf('aria-label="خدمات کاربری"')));
 for(const href of ['/fa/search','/fa/account','/fa/cart'])expect(utilities).toContain('href="'+href+'"');
 expect(html).not.toContain('href="/en/coming-soon"');
 route.pathname='/fa/tours';
 expect(renderToStaticMarkup(createElement(PublicNavigation))).toContain('href="/en/coming-soon"');
});
it('places the published destination disclosure immediately before gallery on home left',()=>{
 const html=renderToStaticMarkup(createElement(PublicNavigation,{destinationMenu:[{id:'shiraz',title:'شیراز',href:'/fa/destinations/shiraz'}]}));
 const left=html.slice(html.indexOf('class="public-home-left"'));
 expect(left.indexOf('aria-controls="nav-destinations-desktop"')).toBeGreaterThan(-1);
 expect(left.indexOf('aria-controls="nav-destinations-desktop"')).toBeLessThan(left.indexOf('aria-controls="nav-gallery-desktop"'));
 expect(left).toContain('href="/fa/destinations/shiraz"');
 expect((html.match(/id="nav-destinations-desktop"/g)??[])).toHaveLength(1);
 expect(html).toContain('aria-controls="nav-destinations-mobile"');
});
it('places contact before membership on the home left with a distinct mobile disclosure and no fake links',()=>{
 route.pathname='/fa';
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 const left=html.slice(html.indexOf('class="public-home-left"'));
 expect(left.indexOf('aria-controls="nav-contact-desktop"')).toBeLessThan(left.indexOf('href="/fa/plans"'));
 expect(left).toContain('href="https://t.me/eli_traveli"');
 expect(left).toContain('href="https://www.instagram.com/eli.traveli"');
 expect(left).toContain('href="tel:+989360021011"');
 expect(left).toMatch(/aria-disabled="true"[^>]*>یوتیوب/);
 expect(left).not.toContain('href="#"');
 expect(html).toContain('aria-controls="nav-contact-mobile"');
 expect((html.match(/id="nav-contact-desktop"/g)??[])).toHaveLength(1);
});
it('provides gallery access filters in distinct desktop and mobile disclosures',()=>{
 route.pathname='/fa';const html=renderToStaticMarkup(createElement(PublicNavigation));
 expect(html).toContain('aria-controls="nav-gallery-desktop"');expect(html).toContain('aria-controls="nav-gallery-mobile"');
 for(const access of ['public','vip','exclusive'])expect(html).toContain('href="/fa/gallery?access='+access+'#gallery-catalog"');
 expect((html.match(/id="nav-gallery-desktop"/g)??[])).toHaveLength(1);
});
it('leaves selected gallery filter announcements to the page instead of guessing from pathname alone',()=>{
 route.pathname='/fa/gallery';const html=renderToStaticMarkup(createElement(PublicNavigation));
 const panel=html.slice(html.indexOf('id="nav-gallery-internal"'),html.indexOf('</ul>',html.indexOf('id="nav-gallery-internal"')));
 expect(panel).toContain('href="/fa/gallery"');expect(panel).not.toContain('aria-current=');
 route.pathname='/fa';
});
it('uses published configured destinations supplied by the server rather than hardcoded navigation values',()=>{
 const html=renderToStaticMarkup(createElement(PublicNavigation,{contactLinks:{instagram:null,telegram:'https://t.me/updated',youtube:'https://www.youtube.com/@traveli',email:'mailto:hello@example.test',phone:null,support:'/fa/contact#purchase-support'}}));
 expect(html).toContain('href="https://t.me/updated"');expect(html).toContain('href="mailto:hello@example.test"');
 expect(html).not.toContain('href="https://t.me/eli_traveli"');
});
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
  for (const href of ['/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs', '/fa/news', '/fa/tours', '/fa/journeys', '/fa/experiences', '/fa/gallery', '/fa/plans', '/fa/search', '/fa/account', '/fa/cart']) expect(html).toContain(`href="${href}"`);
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
 expect(html).toContain('جهان تراولی');
});
it('places shops before gallery in the primary navigation', () => {
 const html=renderToStaticMarkup(createElement(PublicNavigation));
 const nav=html.slice(html.indexOf('id="public-navigation-links"'));
 expect(nav.indexOf('aria-controls="nav-shops"')).toBeLessThan(nav.indexOf('href="/fa/gallery"'));
});

it('places responsibility immediately after contact inside Traveli World on home and internal pages', () => {
 for (const pathname of ['/fa', '/fa/social-responsibility']) {
  route.pathname=pathname;
  const html=renderToStaticMarkup(createElement(PublicNavigation));
  const start=html.indexOf('id="nav-traveli"');
  const panel=html.slice(start,html.indexOf('</ul>',start));
  const destinations=[...panel.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
  expect(destinations.indexOf('/fa/social-responsibility')).toBe(destinations.indexOf('/fa/contact')+1);
 }
});
