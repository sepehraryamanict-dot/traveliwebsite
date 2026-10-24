import { expect, test } from '@playwright/test';
import { appOrigin } from './origin';
import { db } from '../../src/lib/db';
import { ContentManagementService } from '../../src/modules/content/application/service';
import { PrismaContentRepository } from '../../src/modules/content/infrastructure/repository';
test.afterAll(() => db.$disconnect());

test('guests search published products and public gallery but cannot search drafts or VIP content', async ({ page }) => {
  await page.goto('/fa/search');
  await expect(page.getByRole('heading', { name: 'برای شروع، یک عبارت جست‌وجو کنید' })).toBeVisible();
  await page.getByLabel('عبارت جست‌وجو').fill('حلقه');
  await page.getByLabel('نوع نتیجه').selectOption('jeweli');
  await page.getByRole('button', { name: 'جست‌وجو', exact: true }).click();
  await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${appOrigin}/fa/search`);
  for (const q of ['گردنبند', 'vip', 'vip local narrative']) {
    await page.goto(`/fa/search?${new URLSearchParams({ q })}`);
    await expect(page.getByText('نتیجه‌ای برای این جست‌وجو پیدا نشد.', { exact: true })).toBeVisible();
  }
  await page.goto('/fa/search?q=public&type=gallery');
  await page.getByRole('link', { name: 'روایت public', exact: true }).click();
  await expect(page).toHaveURL(/\/fa\/gallery#gallery-public-sample$/);
  await expect(page.locator('#gallery-public-sample')).toBeVisible();
  await page.goto('/fa/search?q=سفر&q=کمپ');
  await expect(page.locator('main').getByRole('alert')).toContainText('عبارت یا فیلتر جست‌وجو معتبر نیست');
});

test('pagination preserves query filters and sort and handles pages beyond the available results', async ({ page }) => {
  const service = new ContentManagementService(new PrismaContentRepository(db));
  const actor = { id: (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id, roles: ['Admin'] };
  const token = `searchpages${Date.now()}`;
  for (let index = 0; index < 13; index++) {
    let item = await service.create(actor, { locale: 'fa', kind: 'news', slug: `${token}-${index}`, title: `خبر ${token} ${index}`, body: 'روایت عمومی آزمون صفحه‌بندی' });
    for (const state of ['Internal Review', 'Approved', 'Published'] as const) item = await service.move(actor, item.id, item.version, state);
  }
  const parameters = new URLSearchParams({ q: token, type: 'news', sort: 'newest' });
  await page.goto(`/fa/search?${parameters}`);
  await expect(page.locator('main li')).toHaveCount(12);
  await page.getByRole('link', { name: 'صفحهٔ بعد', exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator('main li')).toHaveCount(1);
  await expect(page.getByLabel('نوع نتیجه')).toHaveValue('news');
  await expect(page.getByLabel('مرتب‌سازی نتایج')).toHaveValue('newest');
  await page.goto(`/fa/search?${parameters}&page=3`);
  await page.getByRole('link', { name: 'بازگشت به صفحهٔ اول', exact: true }).click();
  await expect(page).toHaveURL(/page=1/);
});

test('search navigation works on mobile with no overflow and the brand layout renders on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fa');
  await page.getByRole('button', { name: 'باز کردن منو' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'بستن منو' })).toHaveAttribute('aria-expanded','true');
  const searchLink=page.getByRole('navigation', { name: 'ناوبری اصلی' }).getByRole('link', { name: 'جست‌وجو', exact: true });
  // Utilities precede the menu toggle in DOM order; reach them by reverse Tab.
  for(let index=0;index<12&&!await searchLink.evaluate(node=>node===document.activeElement);index++)await page.keyboard.press('Shift+Tab');
  await expect(searchLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${appOrigin}/fa/search`);
  await expect(page.getByRole('button', { name: 'باز کردن منو' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByLabel('عبارت جست‌وجو').fill('سفر');
  await page.getByRole('button', { name: 'جست‌وجو', exact: true }).click();
  await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/public-search-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/public-search-desktop.png', fullPage: true });
});
