import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { GalleryHero } from './gallery-hero';

it('renders the approved three collections and preserves combined discovery filters', () => {
  const html = renderToStaticMarkup(createElement(GalleryHero, { access: 'vip', category: 'desert', q: 'نور' }));
  expect(html).toContain('ایران، از نگاه الی');
  for (const title of ['سواحل خلیج فارس', 'کویر لوت', 'جنگل‌های کاسپین']) expect(html).toContain(title);
  expect(html).toContain('eli-sunset-v1');
  expect(html).toContain('category=desert');
  expect(html).toContain('access=exclusive');
  expect(html).toContain('aria-current="page"');
  expect(html).not.toContain('type="search"');
  expect(html).not.toContain('The Desert');
});

it('does not label the all-level catalog as a public-only selection', () => {
  const html = renderToStaticMarkup(createElement(GalleryHero, {}));
  expect(html).not.toContain('aria-current="page"');
});
