import { expect, test } from '@playwright/test';

test('social responsibility advances right after Jeweli and releases vertically into contact', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('/fa');
  const section = page.locator('#home-fan-club');
  await expect(section).toHaveAttribute('data-pinned', 'true');
  await expect(section.locator('article')).toHaveCount(6);
  expect(await page.evaluate(() => {
    const jeweli = document.querySelector('.home-jeweli')!;
    const fanclub = document.querySelector('#home-fan-club')!;
    const contact = document.querySelector('.home-contact')!;
    return Boolean(jeweli.compareDocumentPosition(fanclub) & Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(fanclub.compareDocumentPosition(contact) & Node.DOCUMENT_POSITION_FOLLOWING);
  })).toBe(true);
  const top = await section.evaluate(element => element.getBoundingClientRect().top + window.scrollY);
  for (let index = 0; index < 6; index++) {
    await page.evaluate(({ top, index }) => window.scrollTo({ top: top + index * innerWidth, behavior: 'instant' }), { top, index });
    const panel = section.locator('article').nth(index);
    await expect.poll(async () => Math.abs((await panel.boundingBox())!.x)).toBeLessThan(3);
    await expect(section.locator('.home-fanclub-steps button').nth(index)).toHaveAttribute('aria-current', 'step');
    await expect.poll(() => panel.locator('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.mouse.wheel(0, 720);
  await expect.poll(async () => (await page.locator('.home-contact').boundingBox())!.y).toBeLessThan(960);
  await expect.poll(async () => (await page.locator('.home-fanclub-stage').boundingBox())!.y).toBeLessThan(0);
});

test('club and sponsor actions navigate to the matching responsibility sections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('/fa#home-fan-club');
  const section = page.locator('#home-fan-club');
  await expect(section).toHaveAttribute('data-pinned', 'true');
  await page.getByRole('link', { name: 'آشنایی با باشگاه', exact: true }).click();
  await expect(page).toHaveURL(/\/fa\/social-responsibility#club$/);
  await expect(page.getByRole('heading', { name: 'جای تو در جمع ما خالی‌ست', exact: true })).toBeVisible();
  await page.goto('/fa#home-fan-club');
  await expect(section).toHaveAttribute('data-pinned', 'true');
  await page.getByRole('button', { name: 'نمایش همراه شو', exact: true }).click();
  await page.getByRole('link', { name: 'حامی یک برنامه می‌شوم', exact: true }).click();
  await expect(page).toHaveURL(/\/fa\/social-responsibility#sponsors$/);
  await expect(page.getByRole('heading', { name: 'هر حمایت، بخشی از مسیر را می‌سازد' })).toBeVisible();
});

test('mobile and reduced motion keep all six panels in normal document flow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/fa');
  const section = page.locator('#home-fan-club');
  await expect(section).toHaveAttribute('data-pinned', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(section).toHaveAttribute('data-pinned', 'false');
  await expect(section.locator('article[inert]')).toHaveCount(0);
  const first = (await section.locator('article').first().boundingBox())!;
  const last = (await section.locator('article').last().boundingBox())!;
  expect(last.y).toBeGreaterThan(first.y + first.height);
});
