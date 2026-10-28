import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { BrandLogo } from './brand-logo';
it('uses the supplied logo asset with an accessible brand name', () => {
  const html = renderToStaticMarkup(createElement(BrandLogo));
  expect(html).toContain('traveli-logo-transparent.png');
  expect(html).toContain('alt="TRAVELI — هنر سفر و ماجراجویی"');
});
