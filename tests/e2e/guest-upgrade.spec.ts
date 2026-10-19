import { test, expect } from '@playwright/test';
test('an anonymous plan selection opens login instead of an application error', async ({ page }) => {
  await page.goto('/fa/plans');
  await page.getByRole('link', { name: 'انتخاب VIP', exact: true }).click();
  await expect(page).toHaveURL(/\/fa\/login$/);
  await expect(page.getByRole('heading', { name: 'ورود', exact: true })).toBeVisible();
});
