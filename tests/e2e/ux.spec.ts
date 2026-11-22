import { test, expect } from '@playwright/test';

test('home tour category controls remain visible inside their section at mobile and desktop widths',async({page})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/fa', { waitUntil: 'domcontentloaded' });
  const banner=page.locator('.home-tours');await banner.scrollIntoViewIfNeeded();
  const controls=banner.getByRole('navigation',{name:'کشف دسته‌های تور'}).getByRole('link');await expect(controls).toHaveCount(4);
  const box=(await banner.boundingBox())!;
  for(const control of await controls.all()){
   const rect=(await control.boundingBox())!;expect(rect.x).toBeGreaterThanOrEqual(box.x);expect(rect.y).toBeGreaterThanOrEqual(box.y);expect(rect.x+rect.width).toBeLessThanOrEqual(box.x+box.width+1);expect(rect.y+rect.height).toBeLessThanOrEqual(box.y+box.height+1);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
for(const width of [390,1199,1200,1320,1321,1440]) test(`home secondary links are unique and accessible at the header breakpoints (${width}px)`, async ({page})=>{
  await page.setViewportSize({width,height:900}); await page.goto('/fa', { waitUntil: 'domcontentloaded' });
  const header=page.getByRole('navigation',{name:'ناوبری اصلی'});
  const toggle=header.locator('button[aria-controls="public-navigation-links"]'),compact=await toggle.isVisible();
  if(compact) await expect(toggle).toHaveAccessibleName('باز کردن منو');
  if(compact) await expect(async () => {
    // The server-rendered button may appear before React attaches its handler.
    if(await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true', {timeout:1000});
  }).toPass({timeout:15000});
  const gallery=header.getByRole('button',{name:'گالری',exact:true});
  await expect(gallery).toHaveCount(1);await gallery.click();
  await expect(header.getByRole('link',{name:'عکس‌های VIP',exact:false})).toHaveAttribute('href','/fa/gallery?access=vip#gallery-catalog');
  await page.keyboard.press('Escape');await expect(gallery).toBeFocused();
  await expect(header.getByRole('link',{name:'عضویت',exact:true})).toHaveCount(1);
  const contact=header.getByRole('button',{name:'ارتباط',exact:true});
  await expect(contact).toHaveCount(1);await contact.click();
  await expect(header.getByRole('link',{name:'کانال تلگرام',exact:true})).toHaveAttribute('href','https://t.me/eli_traveli');
  await expect(header.getByRole('button',{name:'یوتیوب به‌زودی'})).toBeDisabled();
  await page.keyboard.press('Escape');await expect(contact).toBeFocused();
  if(!compact){
   const controls=header.locator('.public-primary-nav .public-nav-group > button, .public-home-secondary > a, .public-home-secondary .public-nav-group > button');
   const metrics=await controls.evaluateAll(nodes=>nodes.filter(node=>node.getClientRects().length>0).map(node=>{const css=getComputedStyle(node);return [css.fontFamily,css.fontSize,css.fontWeight,css.minHeight,css.padding,css.lineHeight].join('|');}));
   expect(new Set(metrics).size).toBe(1);
   const gaps=await header.locator('.public-primary-nav, .public-home-left').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).gap));expect(new Set(gaps).size).toBe(1);
  }
  const trigger=header.getByRole('button',{name:'کشف تراولی'}); await trigger.click();
  await page.keyboard.press('Escape'); await expect(trigger).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(compact)await page.keyboard.press('Escape');
  await page.screenshot({path:`.local/partners-a-header-${width}.png`});
});
test('mobile menu supports keyboard, active links and route dismissal without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fa/plans');
  const toggle = page.getByRole('button', { name: 'باز کردن منو' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(page.getByRole('button', { name: 'بستن منو' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('link', { name: 'عضویت', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.getByRole('button', { name: 'گالری', exact: true }).click();
  await page.getByRole('link', { name: 'همه تصاویر', exact: false }).first().click();
  await expect(page).toHaveURL(/\/fa\/gallery$/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('authentication offers registration, password visibility and accessible pending/error feedback', async ({ page }) => {
  await page.goto('/fa/login');
  await expect(page.getByRole('link', { name: 'ساخت حساب رایگان' })).toHaveAttribute('href', '/fa/register');
  const password = page.getByLabel('رمز عبور', { exact: true });
  await password.fill('Local-user-password-123');
  await page.getByRole('button', { name: 'نمایش رمز عبور' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'پنهان کردن رمز عبور' }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByLabel('ایمیل', { exact: true }).fill('ux-fixture@example.test');
  let release!: () => void;
  await page.route('**/api/auth/sign-in/email', async route => { await new Promise<void>(resolve => { release = resolve; }); await route.fulfill({ status: 401, json: { error: 'INVALID_CREDENTIALS' } }); });
  await page.getByRole('button', { name: 'ورود', exact: true }).click();
  await expect(page.getByRole('button', { name: 'در حال ورود…' })).toBeDisabled();
  await expect(page.locator('form')).toHaveAttribute('aria-busy', 'true');
  release();
  await expect(page.locator('form').getByRole('alert')).toContainText('اطلاعات ورود');
  await expect(page.getByRole('button', { name: 'ورود', exact: true })).toBeEnabled();
  await page.getByRole('link', { name: 'ساخت حساب رایگان' }).click();
  await expect(page.getByRole('link', { name: 'ورود به حساب' })).toHaveAttribute('href', '/fa/login');
  await expect(page.getByText('حداقل ۱۲ نویسه')).toBeVisible();
});
test('brand colors and useful membership copy appear without exposing technical benefit names', async ({ page }) => {
  await page.goto('/fa/plans');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand-primary').trim())).toBe('#5ee6ed');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand-pink').trim())).toBe('#f579d8');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand-yellow').trim())).toBe('#fbc448');
  await expect(page.getByText('دسترسی به گالری عمومی', { exact: true })).toHaveCount(3);
  await expect(page.getByText('gallery.', { exact: false })).toHaveCount(0);
  await page.goto('/fa/gallery');
  await expect(page.getByRole('link', { name: 'مشاهده طرح‌های عضویت' })).toHaveCount(2);
});
test('form inputs keep readable mobile type and distinct boundaries', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fa/login');
  const style = await page.getByLabel('ایمیل', { exact: true }).evaluate(input => {
    const css = getComputedStyle(input);
    return { fontSize: parseFloat(css.fontSize), border: css.borderTopColor, background: css.backgroundColor };
  });
  expect(style.fontSize).toBeGreaterThanOrEqual(16);
  const passwordPadding = await page.getByLabel('رمز عبور', { exact: true }).evaluate(input => parseFloat(getComputedStyle(input).paddingInlineEnd));
  expect(passwordPadding).toBeGreaterThanOrEqual(64);
  const luminance = (rgb: string) => {
    const [r, g, b] = rgb.match(/\d+/g)!.slice(0, 3).map(Number).map(value => { const channel = value / 255; return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const light = Math.max(luminance(style.border), luminance(style.background));
  const dark = Math.min(luminance(style.border), luminance(style.background));
  expect((light + .05) / (dark + .05)).toBeGreaterThanOrEqual(3);
});
