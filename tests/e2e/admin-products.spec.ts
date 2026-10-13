import { test, expect, type Page } from '@playwright/test';
import { appOrigin } from './origin';
import { db } from '../../src/lib/db';
import { ProductManagementService } from '../../src/modules/products/application/service';
import { PrismaProductRepository } from '../../src/modules/products/infrastructure/repository';
test.afterAll(() => db.$disconnect());
async function admin(page: Page) { expect((await page.request.post('/api/auth/sign-in/email', { headers: { origin: appOrigin }, data: { email: 'admin@example.test', password: 'Local-test-admin-password-123' } })).ok()).toBe(true); }
async function createFields(page: Page, storefront: 'JEWELI' | 'TRAVEL_SHOP', slug: string) {
  await page.getByLabel('مجموعه', { exact: true }).selectOption(storefront);
  await page.getByLabel('دسته‌بندی', { exact: true }).selectOption(storefront === 'JEWELI' ? 'jeweli-rings' : 'travel-camping');
  await page.getByLabel('شناسه کالا (SKU)').fill(slug);
  await page.getByLabel('شناسه URL').fill(slug);
  await page.getByLabel('عنوان', { exact: true }).fill(`محصول ${slug}`);
  await page.getByLabel('توضیحات').fill('توضیحات آزمایشی مدیر');
  await page.getByLabel('رسانه عمومی').selectOption(storefront === 'JEWELI' ? 'catalog-jeweli-sample' : 'catalog-travel-sample');
}
test('guest redirects and ordinary members see no private catalog fields', async ({ page }) => {
  await page.goto('/fa/admin/products'); await expect(page).toHaveURL(`${appOrigin}/fa/login`);
  const email = `product-member-${Date.now()}@example.test`;
  await page.request.post('/api/auth/sign-up/email', { headers: { origin: appOrigin }, data: { email, name: 'عضو آزمون', password: 'Product-member-password-123' } });
  await page.goto('/fa/admin/products');
  await expect(page.getByRole('heading', { name: 'دسترسی مجاز نیست' })).toBeVisible();
  await expect(page.getByLabel('عنوان', { exact: true })).toHaveCount(0);
  await expect(page.getByText('نمونه گردنبند پیش‌نویس')).toHaveCount(0);
});
test('admin creates both storefronts, validates input and publishes and withdraws through the form', async ({ page }) => {
  test.setTimeout(120000);
  await admin(page);
  for (const storefront of ['JEWELI', 'TRAVEL_SHOP'] as const) {
    const slug = `manager-${storefront.toLowerCase().replace('_','-')}-${Date.now()}`;
    await page.goto('/fa/admin/products');
    await createFields(page, storefront, slug);
    await page.getByLabel('قیمت').fill('12.5');
    await page.getByRole('button', { name: 'ایجاد پیش‌نویس' }).click();
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('عنوان', { exact: true })).toHaveValue(`محصول ${slug}`);
    await expect(page.getByLabel('قیمت')).toHaveValue('12.5');
    await expect(page.getByLabel('دسته‌بندی', { exact: true })).toHaveValue(storefront === 'JEWELI' ? 'jeweli-rings' : 'travel-camping');
    await expect(page.getByLabel('رسانه عمومی')).toHaveValue(storefront === 'JEWELI' ? 'catalog-jeweli-sample' : 'catalog-travel-sample');
    await page.getByLabel('قیمت').fill('20000');
    await page.getByLabel('مشخصات محصول').fill('{broken');
    await page.getByRole('button', { name: 'ایجاد پیش‌نویس' }).click();
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('مشخصات محصول')).toHaveAttribute('aria-invalid', 'true');
    await page.getByLabel('مشخصات محصول').fill('[{"key":"جنس","value":"نمونه"}]');
    await page.getByRole('button', { name: 'ایجاد پیش‌نویس' }).click();
    await expect(page).toHaveURL(/\/fa\/admin\/products\/[^/]+$/);
    for (const label of ['ارسال برای بررسی', 'تأیید محصول', 'انتشار محصول']) await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.getByText('منتشرشده', { exact: true })).toBeVisible();
    const base = storefront === 'JEWELI' ? '/fa/jeweli' : '/fa/travel-shop';
    await expect(page.getByRole('link', { name: 'مشاهده نسخه منتشرشده' })).toHaveAttribute('href', `${base}/${slug}`);
    expect((await page.request.get(`${base}/${slug}`)).status()).toBe(200);
    await page.getByLabel('عنوان', { exact: true }).fill('ویرایش پیش‌نویس مدیر');
    await page.getByLabel('شناسه URL').fill(`${slug}-draft`);
    await page.getByRole('button', { name: 'ذخیره تغییرات' }).click();
    await expect(page.getByText('پیش‌نویس', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'مشاهده نسخه منتشرشده' })).toHaveAttribute('href', `${base}/${slug}`);
    expect(await (await page.request.get(`${base}/${slug}`)).text()).toContain(`محصول ${slug}`);
    await page.getByRole('button', { name: 'برداشتن از انتشار', exact: true }).click();
    await expect(page.getByText('بایگانی‌شده', { exact: true })).toBeVisible();
    expect((await page.request.get(`${base}/${slug}`)).status()).toBe(404);
  }
});
test('managers filter the product list by storefront and category', async ({ page }) => {
  await admin(page); await page.goto('/fa/admin/products');
  await expect(page.getByLabel('فیلتر مجموعه')).toBeVisible();
  await page.getByLabel('فیلتر مجموعه').selectOption('JEWELI');
  await page.getByLabel('فیلتر دسته‌بندی').selectOption('jeweli-necklaces');
  await page.getByRole('button', { name: 'اعمال فیلتر محصولات' }).click();
  await expect(page.getByRole('link', { name: 'نمونه گردنبند پیش‌نویس', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'نمونه حلقه سفر', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'نمونه چادر سفر', exact: true })).toHaveCount(0);
  await page.goto('/fa/admin/products?storefront=TRAVEL_SHOP&categoryId=jeweli-necklaces');
  await expect(page.getByRole('link', { name: 'نمونه گردنبند پیش‌نویس', exact: true })).toHaveCount(0);
});
test('stale edits preserve typed values and member replay of an Admin action writes nothing', async ({ page, browser }) => {
  await admin(page); await page.goto('/fa/admin/products');
  const slug = `conflict-${Date.now()}`;
  await createFields(page, 'JEWELI', slug);
  const createRequest = page.waitForRequest(request => request.method() === 'POST' && !!request.headers()['next-action']);
  await page.getByRole('button', { name: 'ایجاد پیش‌نویس' }).click();
  const captured = await createRequest;
  await expect(page).toHaveURL(/\/fa\/admin\/products\/[^/]+$/);
  const productId = new URL(page.url()).pathname.split('/').at(-1)!;
  const actor = { id: (await db.user.findUniqueOrThrow({ where: { email: 'admin@example.test' } })).id, roles: ['Admin'] };
  const service = new ProductManagementService(new PrismaProductRepository(db), 'IRR');
  await service.move(actor, productId, 1, 'Internal Review');
  await page.getByLabel('عنوان', { exact: true }).fill('متن محفوظ در تعارض');
  await page.getByRole('button', { name: 'ذخیره تغییرات' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('نسخه جدیدتری');
  await expect(page.getByLabel('عنوان', { exact: true })).toHaveValue('متن محفوظ در تعارض');
  await expect(page.getByRole('button', { name: 'بازخوانی نسخه جدید' })).toBeVisible();
  const member = await browser.newContext();
  try {
    await member.request.post(`${appOrigin}/api/auth/sign-up/email`, { headers: { origin: appOrigin }, data: { email: `replay-${Date.now()}@example.test`, name: 'عضو', password: 'Product-member-password-123' } });
    const forged = `${slug}-forged`;
    const denied = await member.request.post(`${appOrigin}/fa/admin/products`, { headers: { origin: appOrigin, 'next-action': captured.headers()['next-action'], 'content-type': captured.headers()['content-type'] }, data: captured.postData()!.replaceAll(slug, forged) });
    expect(await denied.text()).toContain('FORBIDDEN');
    expect(await db.product.findUnique({ where: { sku: forged } })).toBeNull();
    expect((await db.product.findUniqueOrThrow({ where: { id: productId } })).version).toBe(2);
  } finally { await member.close(); }
});
