import { appOrigin } from './origin';
import { test, expect } from '@playwright/test';
test('Persian shell and English entry preserve locale and indexation', async ({ page, request }) => {
  await page.goto('/fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${appOrigin}/fa`);
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/coming-soon$/);
  await expect(page.getByRole('heading', { name: 'Coming soon' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  const englishHtml = await (await request.get('/en/coming-soon')).text();
  expect(englishHtml.match(/<meta name="robots"/g)).toHaveLength(1);
  expect(englishHtml).toContain('content="noindex, nofollow"');
  expect((await request.get('/de')).status()).toBe(404);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/en/');
});
