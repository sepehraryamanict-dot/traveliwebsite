import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import AdminLayout from './layout';
it('makes accommodation management directly reachable alongside existing admin modules', () => {
  const html = renderToStaticMarkup(<AdminLayout>content</AdminLayout>);
  for (const href of ['/fa/admin/stays', '/fa/admin/narratives', '/fa/admin/products','/fa/admin/collections']) expect(html).toContain(`href="${href}"`);
});
