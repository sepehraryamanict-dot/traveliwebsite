import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ usePathname: () => '/fa' }));
import { PublicNavigation } from './public-navigation';
it('groups discovery and independent shops as keyboard disclosure controls while retaining shared services', () => {
  const html = renderToStaticMarkup(createElement(PublicNavigation));
  expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="nav-discover"/);
  expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="nav-shops"/);
  for (const href of ['/fa/jeweli', '/fa/travel-shop', '/fa/souvenirs', '/fa/news', '/fa/tours', '/fa/journeys', '/fa/experiences', '/fa/gallery', '/fa/plans', '/fa/search', '/fa/account', '/fa/cart', '/en/coming-soon']) expect(html).toContain(`href="${href}"`);
});
