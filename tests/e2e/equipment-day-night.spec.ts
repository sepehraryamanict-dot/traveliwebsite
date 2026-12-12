import {expect,test} from '@playwright/test';
test('equipment day and night themes, persistence, navigation and mobile layout',async({page})=>{
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width:1632,height:964});
 await page.goto('/fa/travel-shop');
 await expect(page.locator('#equipment-heading')).toBeVisible();
 await expect(page.locator('.equipment-backpack img')).toHaveJSProperty('complete',true);
 await expect(page.locator('.equipment-detail')).toHaveCount(4);
 await expect(page.locator('.equipment-specification')).toHaveCount(3);
 await expect(page.locator('.equipment-details')).toContainText('جیب کمربند');
 await expect(page.locator('.equipment-specifications')).toContainText('۱٫۷۸');
 await expect.poll(()=>page.locator('.equipment-detail-crop img').evaluateAll(images=>images.every(image=>(image as HTMLImageElement).naturalWidth>0))).toBe(true);
 await page.getByRole('button',{name:'فعال کردن حالت شب'}).click();
 await expect(page.locator('[data-equipment-theme]')).toHaveAttribute('data-equipment-theme','dark');
 await expect(page.locator('[data-equipment-theme]')).toHaveCSS('background-color','rgb(17, 26, 32)');
 await page.screenshot({path:'.local/equipment-qa/desktop-dark.png'});
 await page.reload();
 await expect(page.getByRole('button',{name:'فعال کردن حالت روز'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'فعال کردن حالت روز'}).click();
 await expect(page.locator('[data-equipment-theme]')).toHaveAttribute('data-equipment-theme','light');
 await page.screenshot({path:'.local/equipment-qa/desktop-light.png'});
 await page.locator('.equipment-primary').click();
 await expect(page).toHaveURL(/#store-catalog$/);
 await page.locator('.equipment-categories a').filter({hasText:'کمپینگ'}).click();
 await expect(page).toHaveURL(/category=camping/);
 await expect(page.locator('select[name=category]')).toHaveValue('camping');
 await page.goto('/fa/travel-shop');
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  for(const mode of ['dark','light']){
   const current=await page.locator('[data-equipment-theme]').getAttribute('data-equipment-theme');
   if(current!==mode)await page.locator('.travel-theme-toggle').click();
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
   await page.screenshot({path:`.local/equipment-qa/mobile-${width}-${mode}.png`,fullPage:true});
   await page.screenshot({path:`.local/equipment-qa/viewport-${width}-${mode}.png`});
  }
 }
 await page.getByRole('button',{name:'باز کردن منوی تجهیزات سفر'}).click();
 await expect(page.locator('#travel-shop-category-nav')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#travel-shop-category-nav')).toBeHidden();
 expect(errors).toEqual([]);
});
