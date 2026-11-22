import { expect, test } from '@playwright/test';
import { appOrigin } from './origin';

test('dashboard requires sign in', async ({ page }) => {
  await page.goto('/fa/admin');
  await expect(page).toHaveURL(`${appOrigin}/fa/login`);
});

test('admin can use the dashboard and shared management navigation on mobile', async ({ page }) => {
  expect((await page.request.post('/api/auth/sign-in/email', { headers: { origin: appOrigin }, data: { email: 'admin@example.test', password: 'Local-test-admin-password-123' } })).ok()).toBe(true);
  await page.goto('/fa/admin');
  await expect(page.getByRole('heading', { name: 'پیشخوان مدیریت', exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  for (const title of ['محتوای فارسی', 'جوولی', 'تجهیزات سفر']) await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  const contentCard = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'محتوای فارسی', exact: true }) });
  await expect(contentCard.getByRole('term')).toHaveText(['ثبت‌شده', 'در سایت منتشر است']);
  await expect(contentCard.getByRole('definition')).toHaveCount(2);
  await page.getByRole('link', { name: 'مدیریت جوولی', exact: true }).click();
  await expect(page).toHaveURL(/storefront=JEWELI/);
  await page.getByRole('navigation', { name: 'ناوبری مدیریت' }).getByRole('link', { name: 'پیشخوان', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'پیشخوان مدیریت', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/admin-dashboard-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/admin-dashboard-desktop.png', fullPage: true });
});
