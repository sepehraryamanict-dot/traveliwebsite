import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
vi.mock('../../../modules/content/infrastructure/site-pages', () => ({ readSitePage: async () => ({ page: { body: 'Email: community@example.test' }, unavailable: false }) }));
import Page from './page';
import { HomeFanClub } from '../../../components/home/home-fan-club';

it('exposes the four missions and all approved participation/report sections through real fragment links', async () => {
 const html = renderToStaticMarkup(await Page());
 for (const id of ['commitments','nature-cleanup','tree-planting','education','local-businesses','programs','club','sponsors','reports','stories','faq','join']) expect(html).toContain(`id="${id}"`);
 const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
 for (const match of html.matchAll(/href="#([^"]+)"/g)) expect(ids.has(match[1]), `missing destination ${match[1]}`).toBe(true);
 for (let image = 1; image <= 7; image++) expect(decodeURIComponent(html)).toContain(`/images/home/fanclub/${image}.webp`);
 expect(html).toContain('mailto:community@example.test');
 expect(html).not.toContain('action="/api');
});

it('connects each homepage mission to its own page anchor rather than a generic contact dialog', () => {
 const html = renderToStaticMarkup(<HomeFanClub />);
 for (const anchor of ['club','nature-cleanup','tree-planting','education','local-businesses','join','sponsors']) expect(html).toContain(`href="/fa/social-responsibility#${anchor}"`);
});

it('opens a sponsor request with the correct role already selected', async () => {
 const html=renderToStaticMarkup(await Page({searchParams:Promise.resolve({role:'sponsor'})}));
 expect(html).toContain('<option selected="">حامی یک برنامه</option>');
});
