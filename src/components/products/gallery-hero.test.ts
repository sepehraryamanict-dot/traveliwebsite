import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { GalleryHero } from './gallery-hero';
it('offers the real gallery catalog and membership paths in its photographic hero',()=>{
 const html=renderToStaticMarkup(createElement(GalleryHero));
 expect(html).toContain('hero-gallery.webp');
 expect(html).toContain('href="#gallery-catalog"');
 expect(html).toContain('href="/fa/plans"');
});
