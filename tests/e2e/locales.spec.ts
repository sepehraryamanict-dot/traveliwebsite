import { test, expect } from '@playwright/test';
test('Persian shell and English entry preserve locale and indexation', async ({ page, request }) => {
  await page.goto('/fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'http://127.0.0.1:3000/fa');
  await page.getByRole('link', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/coming-soon$/);
  await expect(page.getByRole('heading', { name: 'Coming soon' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  expect((await request.get('/de')).status()).toBe(404);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/en/');
});
