import { expect, test } from '@playwright/test';
import { appOrigin } from './origin';

test('unpublished brand pages and alias are usable without fabricated facts or indexation', async ({ page }) => {
  for (const path of ['/fa/about-eli','/fa/contact']) {
    await page.goto(path);
    await expect(page.getByText('اطلاعات این صفحه به‌زودی منتشر می‌شود.',{exact:true})).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',`${appOrigin}${path}`);
  }
  const sitemap=await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).not.toContain(`${appOrigin}/fa/contact`);expect(sitemap).not.toContain(`${appOrigin}/fa/about-eli`);
  await page.goto('/fa/about');await expect(page).toHaveURL(`${appOrigin}/fa/about-eli`);
  await page.goto('/fa/admin/pages');await expect(page).toHaveURL(`${appOrigin}/fa/login`);
});

test('admin manages both page slots, preserves published copy on draft edits and retains conflicting text', async ({ page }) => {
  test.setTimeout(120000);
  expect((await page.request.post('/api/auth/sign-in/email',{headers:{origin:appOrigin},data:{email:'admin@example.test',password:'Local-test-admin-password-123'}})).ok()).toBe(true);
  const editors:Record<string,string>={};
  for(const slug of ['about-eli','contact']) {
    await page.goto('/fa/admin/pages');await page.getByRole('combobox',{name:'صفحه',exact:true}).selectOption(slug);
    await page.getByRole('textbox',{name:'عنوان صفحه',exact:true}).fill(`عنوان عمومی ${slug}`);
    await page.getByRole('textbox',{name:'متن صفحه',exact:true}).fill(`PUBLIC_PAGE_COPY_${slug}`);
    await page.getByRole('button',{name:'ایجاد پیش‌نویس صفحه',exact:true}).click();
    await expect(page).toHaveURL(/\/fa\/admin\/content\/[^/?]+$/);editors[slug]=page.url();
    for(const state of ['Internal Review','Approved','Published'])await page.getByRole('button',{name:state,exact:true}).click();
    await expect(page.getByRole('status')).toHaveText('Published');
    await page.goto(`/fa/${slug}`);await expect(page.getByText(`PUBLIC_PAGE_COPY_${slug}`,{exact:true})).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/index, follow/);
    await page.goto(`/fa/search?${new URLSearchParams({q:`PUBLIC_PAGE_COPY_${slug}`,type:'pages'})}`);
    await expect(page.getByRole('link',{name:`عنوان عمومی ${slug}`,exact:true})).toHaveAttribute('href',`/fa/${slug}`);
  }
  await page.goto(editors['about-eli']);const stale=await page.context().newPage();await stale.goto(editors['about-eli']);
  await page.getByRole('textbox',{name:'عنوان',exact:true}).fill('PRIVATE_PAGE_DRAFT_TITLE');await page.getByRole('textbox',{name:'متن',exact:true}).fill('PRIVATE_PAGE_DRAFT_BODY');
  await page.getByRole('button',{name:'ذخیره ویرایش',exact:true}).click();await expect(page.getByRole('status')).toHaveText('Draft');
  await stale.getByRole('textbox',{name:'متن',exact:true}).fill('STALE_UNSAVED_COPY');await stale.getByRole('button',{name:'ذخیره ویرایش',exact:true}).click();
  await expect(stale.locator('main').getByRole('alert')).toContainText('نسخهٔ جدیدتری');await expect(stale.getByRole('textbox',{name:'متن',exact:true})).toHaveValue('STALE_UNSAVED_COPY');await stale.close();
  await page.goto('/fa/about-eli');await expect(page.getByText('PUBLIC_PAGE_COPY_about-eli',{exact:true})).toBeVisible();await expect(page.locator('main')).not.toContainText('PRIVATE_PAGE_DRAFT');
  await page.goto(editors.contact);await page.getByRole('button',{name:'Archived',exact:true}).click();await expect(page.getByRole('status')).toHaveText('Archived');
  await page.goto('/fa/contact');await expect(page.getByText('اطلاعات این صفحه به‌زودی منتشر می‌شود.',{exact:true})).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  expect(await (await page.request.get('/sitemap.xml')).text()).not.toContain(`${appOrigin}/fa/contact`);
  await page.goto('/fa/search?q=PUBLIC_PAGE_COPY_contact&type=pages');await expect(page.getByText('نتیجه‌ای برای این جست‌وجو پیدا نشد.',{exact:true})).toBeVisible();
});

test('members cannot reach editorial drafts and footer is keyboard usable on mobile',async({page})=>{
  const email=`page-member-${Date.now()}@example.test`;
  expect((await page.request.post('/api/auth/sign-up/email',{headers:{origin:appOrigin},data:{name:'خواننده',email,password:'Page-member-password-123'}})).ok()).toBe(true);
  for(const path of ['/fa/admin/pages','/fa/admin/content','/fa/admin/content/guessed']) {
    await page.goto(path);await expect(page.getByRole('heading',{name:'دسترسی مجاز نیست',exact:true})).toBeVisible();await expect(page.getByRole('textbox',{name:'متن',exact:true})).toHaveCount(0);
  }
  await page.setViewportSize({width:390,height:844});await page.goto('/fa');
  const link=page.getByRole('navigation',{name:'پیوندهای تراولی'}).getByRole('link',{name:'ارتباط',exact:true});await link.focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${appOrigin}/fa/contact`);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/managed-contact-mobile.png',fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.goto('/fa/about-eli');await page.screenshot({path:'test-results/managed-about-desktop.png',fullPage:true});
});
