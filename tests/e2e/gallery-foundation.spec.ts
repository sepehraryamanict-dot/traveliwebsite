import { expect, test } from '@playwright/test';

test('active filter removal preserves other filters and clear all recovers the gallery', async ({page})=>{
 await page.goto('/fa/gallery?access=vip&category=desert&q=کویر');
 await page.getByRole('link',{name:'حذف فیلتر دسته‌بندی',exact:true}).click();
 await expect(page).toHaveURL(url=>!url.searchParams.has('category'));
 expect(new URL(page.url()).searchParams.get('access')).toBe('vip');
 expect(new URL(page.url()).searchParams.get('q')).toBe('کویر');
 expect(new URL(page.url()).searchParams.has('category')).toBe(false);
 await page.getByRole('link',{name:'پاک‌کردن همه فیلترها',exact:true}).click();
 await expect(page).toHaveURL(url=>url.search==='');
 expect(new URL(page.url()).search).toBe('');
});

test('authorized preview lightbox traps focus, closes with Escape and restores focus',async({page})=>{
 await page.goto('/fa/gallery');
 const trigger=page.getByRole('button',{name:/بزرگ‌نمایی/}).first();
 await trigger.click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toBeVisible();
 for(let index=0;index<5;index++) {await page.keyboard.press('Tab');expect(await dialog.evaluate(node=>node.contains(document.activeElement))).toBe(true);}
 await page.keyboard.press('Escape');
 await expect(dialog).not.toBeVisible();
 await expect(trigger).toBeFocused();
 await trigger.click();await dialog.getByRole('button',{name:'بستن تصویر'}).click();await expect(dialog).not.toBeVisible();
});

test('collection routes, no-offer details and atlas entry are real destinations',async({page,request})=>{
 for(const access of ['public','vip','exclusive']) {
  const response=await page.goto('/fa/gallery/'+access);expect(response?.status()).toBe(200);
  const cards=page.locator('article[id^="gallery-"]');expect(await cards.count()).toBeGreaterThan(0);
 }
 await page.goto('/fa/gallery');
 const card=page.locator('article[id^="gallery-"]').filter({has:page.getByRole('button',{name:/بزرگ‌نمایی/})}).first();
 await card.getByRole('link',{name:'مشاهده جزئیات عکس',exact:true}).click();
 await expect(page.locator('main h1')).toHaveCount(1);
 await expect(page.getByRole('button',{name:/بزرگ‌نمایی/})).toBeVisible();
 await page.goto('/fa/gallery/vip-sample');
 await expect(page.getByText('قفل شده',{exact:true})).toBeVisible();
 expect(await page.locator('main img').count()).toBe(0);
 expect((await request.get('/api/gallery/vip-sample/media')).status()).toBe(403);
 expect((await request.get('/api/gallery/exclusive-sample/media')).status()).toBe(403);
 await page.goto('/fa/visual-atlas');
 await expect(page.getByRole('status').filter({hasText:'برای این انتخاب'})).toBeVisible();
 await expect(page.getByRole('link',{name:'باز کردن نقشهٔ مقصدها'})).toHaveAttribute('href','/fa/destinations?view=map');
 await page.goto('/fa/gallery/unknown-photo-for-qa');
 await expect(page.getByRole('heading',{name:'عکس پیدا نشد',exact:true})).toBeVisible();
 expect(await page.locator('meta[name=robots][content*=noindex]').count()).toBeGreaterThan(0);
});

test('image failure has a retry action and does not collapse the card',async({page})=>{
 await page.route('**/api/gallery/*/media',route=>route.abort());
 await page.goto('/fa/gallery');
 await page.getByRole('button',{name:/بزرگ‌نمایی/}).first().scrollIntoViewIfNeeded();
 const failure=page.getByRole('status').filter({hasText:'پیش‌نمایش تصویر بارگذاری نشد'}).first();
 await expect(failure).toBeVisible();
 await expect(failure.getByRole('button',{name:'تلاش دوباره'})).toBeVisible();
 expect((await failure.boundingBox())!.height).toBeGreaterThan(100);
});

for(const width of [390,768,1440,1920]) test(`gallery has no overflow at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/fa/gallery');
 await expect(page.locator('main h1')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.evaluate(async()=>{for(const image of document.querySelectorAll<HTMLImageElement>('main img')){image.loading='eager';await image.decode().catch(()=>{});}window.scrollTo(0,0);});
 await page.screenshot({path:`output/photography-2026-12-01/gallery-${width}.png`,fullPage:true,animations:'disabled',style:'nextjs-portal { display: none; }'});
});






