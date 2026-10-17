import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SouvenirCatalog } from './souvenir-catalog';
it('renders an honest empty catalog without unusable filters or invented products', () => {
  const html = renderToStaticMarkup(createElement(SouvenirCatalog, { products: [], query: { invalid: false } }));
  expect(html).toContain('مجموعهٔ نخست در حال آماده‌سازی است');
  expect(html).not.toContain('name="destination"'); expect(html).not.toContain('name="category"');
  expect(html).toContain('هنوز محصولی برای فروش منتشر نشده است');
});
it('renders a recoverable invalid filter state', () => {
  expect(renderToStaticMarkup(createElement(SouvenirCatalog, { products: [], query: { invalid: true } }))).toContain('فیلتر معتبر نیست');
});
