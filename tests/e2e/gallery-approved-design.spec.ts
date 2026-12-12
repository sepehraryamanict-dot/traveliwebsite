import { expect, test } from '@playwright/test';

test('approved gallery layout keeps search, categories and access filters usable', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/fa/gallery');
  await expect(page.getByRole('heading', { name: 'ایران، از نگاه الی' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'منتخب الی' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'سواحل خلیج فارس', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'جنگل‌های کاسپین', exact: true })).toBeVisible();
  const categories = page.getByRole('navigation', { name: 'موضوع عکس‌ها', exact: true });
  const scroller = categories.locator('div').first();
  expect(await scroller.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  await categories.getByRole('button', { name: 'دسته‌های بعدی' }).click();
  await expect.poll(() => scroller.evaluate(node => Math.abs(node.scrollLeft))).toBeGreaterThan(100);
  await categories.getByRole('link', { name: 'غذا و خوراک محلی', exact: true }).focus();
  await expect(categories.getByRole('link', { name: 'غذا و خوراک محلی', exact: true })).toBeInViewport();
  await page.goto('/fa/gallery?access=vip&category=desert');
  await page.getByRole('searchbox', { name: 'جست‌وجوی عکس و مجموعه' }).fill('عبارت ناموجود');
  await page.getByRole('button', { name: 'جست‌وجو در گالری' }).click();
  await expect(page).toHaveURL(/access=vip/);
  await expect(page).toHaveURL(/category=desert/);
  expect(new URL(page.url()).searchParams.get('q')).toBe('عبارت ناموجود');
  await expect(page.getByRole('status').filter({hasText:'هنوز تصویری'})).toBeVisible();
  await page.getByRole('navigation', { name: 'سطح عضویت عکس‌ها' }).getByRole('link', { name: 'عکس‌های اختصاصی' }).click();
  await expect(page).toHaveURL(/access=exclusive/);
  expect(new URL(page.url()).searchParams.get('category')).toBe('desert');
  expect(new URL(page.url()).searchParams.get('q')).toBe('عبارت ناموجود');
  await page.goto('/fa/gallery?q=one&q=two');
  await expect(page.getByRole('alert').filter({hasText:'فیلتر گالری معتبر نیست'})).toBeVisible();
  await page.goto('/fa/gallery');
  await expect(page.getByText('قفل شده', {exact:true})).toHaveCount(2);
  expect((await request.get('/api/gallery/vip-sample/media')).status()).toBe(403);
  expect((await request.get('/api/gallery/exclusive-sample/media')).status()).toBe(403);
  expect(errors).toEqual([]);
});

test('gallery adapts to mobile with working menu and contained category scrolling', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/fa/gallery');
  const menu = page.getByRole('button', {name:'باز کردن منو',exact:true});
  await menu.click();
  await expect(page.getByRole('navigation', {name:'ناوبری اصلی'}).getByRole('button',{name:'کشف سفر',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'کشف سفر',exact:true}).click();
  await expect(page.getByRole('link',{name:'اخبار سفر تازه‌های دنیای سفر'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded','false');
  const geometry=await page.evaluate(()=>({body:document.documentElement.scrollWidth,viewport:innerWidth}));
  expect(geometry.body).toBe(geometry.viewport);
  const cards=page.locator('section[aria-labelledby="gallery-selections-title"] a');
  expect(await cards.count()).toBe(3);
  for(const card of await cards.all()) {const box=await card.boundingBox();expect(box!.width/box!.height).toBeCloseTo(1.4,1);}
});


