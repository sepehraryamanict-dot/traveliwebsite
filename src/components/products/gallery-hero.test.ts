import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { GalleryHero } from './gallery-hero';
import { galleryExhibitions } from '../../modules/gallery/exhibition';
import { isGalleryCategory } from '../../modules/gallery/categories';

it('opens with the desert exhibition and keeps real gallery and navigation paths', () => {
  const html = renderToStaticMarkup(createElement(GalleryHero));
  expect(html).toContain('The Desert');
  expect(html).toContain('A LAND OF SILENCE AND LIGHT');
  expect(html).toContain('exhibition-desert-v1.webp');
  expect(html).not.toContain('<aside');
  expect(html).not.toContain('ناوبری نمایشگاه');
  expect(html).not.toContain('TRAVELI / ELI');
  expect(html).toContain('href="/fa/gallery?category=desert#gallery-catalog"');

  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(html.match(/aria-pressed="false"/g)).toHaveLength(5);
});

it('maps all exhibition themes to the canonical gallery taxonomy', () => {
  expect(galleryExhibitions).toHaveLength(6);
  expect(galleryExhibitions.every(slide => isGalleryCategory(slide.category))).toBe(true);
});
