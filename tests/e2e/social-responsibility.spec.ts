import { expect, test } from '@playwright/test';

test('responsibility menu, all section anchors and seven approved images work', async ({ page }) => {
 await page.setViewportSize({width:1440,height:960});
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/fa/social-responsibility');
 await page.getByRole('button',{name:'جهان تراولی',exact:true}).click();
 const links=await page.locator('#nav-traveli li a').evaluateAll(items=>items.map(item=>item.getAttribute('href')));
 expect(links.indexOf('/fa/social-responsibility')).toBe(links.indexOf('/fa/contact')+1);
 await page.getByRole('button',{name:'جهان تراولی',exact:true}).click();
 const nav=page.getByRole('navigation',{name:'بخش‌های مسئولیت اجتماعی'});
 for(const label of ['حوزه‌های فعالیت','برنامه‌ها','باشگاه الی','حامیان','گزارش‌ها','همراه شو']){
  const link=nav.getByRole('link',{name:label,exact:true});const hash=(await link.getAttribute('href'))!;
  await link.click();await expect(page).toHaveURL(new RegExp(hash+'$'));
  const target=page.locator(hash);await expect(target).toBeVisible();
 }
 for(const image of await page.locator('main img').all()){
  await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate(element=>(element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 }
 await expect(page.locator('main img')).toHaveCount(7);
 expect(errors).toEqual([]);
});

test('sponsor journey preselects its role and only prepares an encoded email draft', async ({page})=>{
 await page.goto('/fa/social-responsibility#sponsors');
 await page.getByRole('link',{name:'پیشنهاد حمایت دارم',exact:true}).click();
 await expect(page).toHaveURL(/role=sponsor#join$/);
 await expect(page.getByLabel('چطور همراه می‌شوی؟')).toHaveValue('حامی یک برنامه');
 await page.getByLabel('کدام حوزه را دوست داری؟').selectOption({label:'همراهی آموزشی'});
 await page.getByLabel('شهر اختیاری').fill('آزمون شهر');
 await page.getByLabel('از علاقه‌مندی یا پیشنهادت بگو اختیاری').fill('دفتر & مداد برای همراهی');
 const emailLink=page.getByRole('link',{name:'نوشتن درخواست در ایمیل'});
 const draft=new URL((await emailLink.getAttribute('href'))!);
 expect(draft.protocol).toBe('mailto:');
 expect(draft.searchParams.get('body')).toContain('حامی یک برنامه');
 expect(draft.searchParams.get('body')).toContain('همراهی آموزشی');
 expect(draft.searchParams.get('body')).toContain('دفتر & مداد برای همراهی');
 // Do not open an email application or send a message during QA.
 await expect(page.getByRole('link',{name:'همه راه‌های ارتباط',exact:true})).toHaveAttribute('href','/fa/contact');
});

test('page and participation remain usable on narrow screens and with reduced motion', async ({page}, testInfo)=>{
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/fa/social-responsibility');
  const overflow=await page.locator('main').evaluate(element=>element.scrollWidth>element.clientWidth+1);
  expect(overflow,`main overflow at ${width}`).toBe(false);
  await page.getByRole('navigation',{name:'بخش‌های مسئولیت اجتماعی'}).getByRole('link',{name:'همراه شو',exact:true}).click();
  await expect(page.getByLabel('چطور همراه می‌شوی؟')).toBeVisible();
  const formControl=await page.getByLabel('چطور همراه می‌شوی؟').boundingBox();expect(formControl!.width).toBeGreaterThan(150);
  if(width===390)await page.screenshot({path:testInfo.outputPath('mobile-join.png')});
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/fa/social-responsibility#faq');
 const faq=page.locator('#faq summary').filter({hasText:'حمایت فقط به‌صورت مالی است؟'});await faq.click();
 await expect(page.locator('#faq details[open]')).toHaveCount(1);
 await page.locator('#faq details[open] summary').press('Enter');
 await expect(page.locator('#faq details[open]')).toHaveCount(0);
});
