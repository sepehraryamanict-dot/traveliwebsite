import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CatalogHero } from './catalog-hero';
import { SouvenirCatalog } from './souvenir-catalog';
for (const jeweli of [true, false]) it('has a temporary related hero image and both journey actions: '+jeweli, () => {
  const html = renderToStaticMarkup(createElement(CatalogHero, {jeweli, base:jeweli?'/fa/jeweli':'/fa/travel-shop',categories:[]}));
  expect(html).toContain(jeweli?'hero-jeweli.webp':'hero-gear.webp');
  expect(html).toContain('href="#store-guide"');
  expect(html).toContain('href="#store-catalog"');
  expect(html).toContain('تصویر موقت');
});
it('gives souvenirs a temporary hero and guide action', () => {
  const html=renderToStaticMarkup(createElement(SouvenirCatalog,{products:[],query:{invalid:false}}));
  expect(html).toContain('hero-souvenirs.webp');
  expect(html).toContain('href="#store-guide"');
});
