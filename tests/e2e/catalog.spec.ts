import { test, expect } from '@playwright/test';
import { appOrigin } from './origin';
test('guests browse separate catalogs and share categories without exposing drafts', async ({ page }) => {
  await page.goto('/fa');
  await page.getByRole('link', { name: 'جوولی', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'جوولی' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toBeVisible();
  await expect(page.getByText('نمونه آزمایشی', { exact: true })).toBeVisible();
  await expect(page.getByText('خرید آنلاین در این مرحله فعال نیست', { exact: true })).toBeVisible();
  await expect(page.getByText('نمونه گردنبند پیش‌نویس')).toHaveCount(0);
  await page.getByLabel('دسته‌بندی محصولات').selectOption('necklaces');
  await page.getByRole('button', { name: 'اعمال دسته‌بندی' }).click();
  await expect(page).toHaveURL(/category=necklaces/);
  await expect(page.getByText('محصولی برای این دسته‌بندی منتشر نشده است.')).toBeVisible();
  for (const query of ['camping', 'unknown', 'rings&category=necklaces']) {
    await page.goto(`/fa/jeweli?category=${query}`);
    await expect(page.getByRole('link', { name: 'نمونه چادر سفر', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${appOrigin}/fa/jeweli`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  }
  await page.goto('/fa/travel-shop');
  await expect(page.getByRole('link', { name: 'نمونه چادر سفر', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toHaveCount(0);
  expect(JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}')['@type']).toBe('ItemList');
});
test('mobile navigation exposes both catalogs without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fa');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  await page.getByRole('link', { name: 'تجهیزات سفر', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'تجهیزات سفر' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
