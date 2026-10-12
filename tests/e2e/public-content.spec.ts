import { appOrigin } from './origin';
import { test, expect } from '@playwright/test';
test('drafts stay private and publication produces canonical public content', async ({ page, request }) => {
  const headers = { origin: appOrigin };
  await request.post('/api/auth/sign-in/email', { headers, data: { email: 'admin@example.test', password: 'Local-test-admin-password-123' } });
  const slug = `public-${Date.now()}`;
  const created = await request.post('/api/admin/content', { headers, data: { operation: 'create', content: { title: 'خبر منتشرشده آزمون', body: 'روایت یک سفر نمونه', slug, kind: 'news', locale: 'fa' } } });
  expect(created.status()).toBe(201);
  const content = await created.json();
  expect((await page.request.get(`/fa/news/${slug}`)).status()).toBe(404);
  let version = content.version;
  for (const state of ['Internal Review', 'Approved', 'Published']) {
    const moved = await request.post('/api/admin/content', { headers, data: { operation: 'move', id: content.id, version, state } });
    expect(moved.status()).toBe(200); version = (await moved.json()).version;
  }
  const response = await page.goto(`/fa/news/${slug}`);
  expect(response!.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'خبر منتشرشده آزمون' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${appOrigin}/fa/news/${slug}`);
  expect(JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() || '{}')['@type']).toBe('NewsArticle');
  expect(await (await page.request.get('/sitemap.xml')).text()).toContain(`/fa/news/${slug}`);
  await page.goto('/fa'); await page.getByRole('link', { name: 'TRAVELI خانه' }).focus(); await expect(page.getByRole('link', { name: 'TRAVELI خانه' })).toBeFocused();
});
