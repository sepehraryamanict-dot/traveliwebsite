import {test,expect} from '@playwright/test';
// Authored only: execution remains blocked by this task's browser-access policy.
test('public destination discovery, invalid recovery and local city journey',async({page})=>{
 await page.goto('/fa/destinations');await expect(page.getByRole('heading',{level:1})).toContainText('ایران و جهان');
 for(const title of ['مقاصد بکر طبیعت‌گردی','جاذبه‌های تاریخی','جاذبه‌های طبیعی','لوکیشن‌های عکاسی','مناسب این فصل','سفرهای کوتاه و آخرهفته','پیشنهاد تراولی'])await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
 await page.goto('/fa/destinations?country=../bad');await expect(page.getByRole('alert')).toContainText('نامعتبر');
 await page.route('https://tile.openstreetmap.org/**',route=>route.abort());await page.goto('/fa/destinations?view=map');await expect(page.getByRole('region',{name:'نقشه تعاملی مقاصد'})).toBeVisible();await expect(page.getByRole('button',{name:'جست‌وجوی مقاصد'})).toBeEnabled();
});
for(const width of [320,360,390,850,851,1100,1101,1199,1200,1320,1321,1366,1440,1650,1920])test(`header and three Home cards remain accessible at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/fa');await expect(page.locator('#discover-traveli article')).toHaveCount(3);await expect(page.locator('#discover-traveli').getByRole('link',{name:'انتخاب مقصد و نقشه'})).toHaveAttribute('href','/fa/destinations');
 await expect(page.getByRole('navigation',{name:'خدمات کاربری',exact:true})).toBeVisible();
 if(width<=850)await expect(page.locator('.public-destination-shortcut')).toBeVisible();
 else await expect(page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true})).toBeVisible();
 const crest=await page.locator('.home-brand-crest').boundingBox(),brand=await page.getByRole('link',{name:'TRAVELI خانه',exact:true}).boundingBox();expect(crest).not.toBeNull();expect(brand).not.toBeNull();expect(Math.abs(brand!.x+brand!.width/2-width/2)).toBeLessThan(1);expect(crest!.width/crest!.height).toBeCloseTo(280/76,2);
 if(width>=1200){const right=await page.locator('#public-navigation-links').getByRole('button',{name:'کشف تراولی',exact:true}).boundingBox(),left=await page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true}).boundingBox(),logo=await page.locator('.public-wordmark .traveli-brand-logo').boundingBox();expect(right).not.toBeNull();expect(left).not.toBeNull();expect(logo).not.toBeNull();expect(Math.abs(right!.y+right!.height/2-(logo!.y+logo!.height/2))).toBeLessThan(12);expect(Math.abs(left!.y-right!.y)).toBeLessThan(1);}
 if(width>=1200){
  const secondary=await page.locator('.public-home-secondary').boundingBox(),utilities=await page.getByRole('navigation',{name:'خدمات کاربری',exact:true}).boundingBox();
  expect(secondary).not.toBeNull();expect(utilities).not.toBeNull();
  expect(Math.abs(secondary!.y+secondary!.height/2-utilities!.y-utilities!.height/2)).toBeLessThan(1);
  expect(secondary!.x-(utilities!.x+utilities!.width)).toBeGreaterThanOrEqual(15);
  for(const selector of ['#public-navigation-links > .public-nav-group:not(.public-home-mobile-link) > button','.public-home-secondary > .public-nav-group > button, .public-home-secondary > a']){
   const boxes=await page.locator(selector).evaluateAll(nodes=>nodes.map(node=>{const rect=node.getBoundingClientRect();return{x:rect.x,right:rect.right};}).sort((a,b)=>a.x-b.x));
   for(let i=1;i<boxes.length;i++)expect(boxes[i].x-boxes[i-1].right).toBeGreaterThanOrEqual(9);
  }
 }
 if(width<1200){await page.getByRole('button',{name:'باز کردن منو',exact:true}).click();await expect(page.locator('#public-navigation-links').getByRole('button',{name:'مقاصد سفر',exact:true})).toBeVisible();}
 else{const menu=page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true});await menu.click();await expect(page.locator('#nav-destinations-desktop')).toBeVisible();await page.keyboard.press('Escape');await expect(menu).toBeFocused();const logo=await page.getByRole('link',{name:'TRAVELI خانه',exact:true}).boundingBox(),button=await menu.boundingBox();expect(logo).not.toBeNull();expect(button).not.toBeNull();expect(button!.x+button!.width<=logo!.x||logo!.x+logo!.width<=button!.x).toBeTruthy();}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('expanding an open compact home menu restores a single aligned desktop row',async({page})=>{
 await page.setViewportSize({width:1100,height:1000});await page.goto('/fa');await page.getByRole('button',{name:'باز کردن منو',exact:true}).click();await page.setViewportSize({width:1440,height:1000});
 const right=await page.locator('#public-navigation-links').getByRole('button',{name:'کشف تراولی',exact:true}).boundingBox(),left=await page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true}).boundingBox();expect(right).not.toBeNull();expect(left).not.toBeNull();expect(Math.abs(right!.y-left!.y)).toBeLessThan(1);await expect(page.locator('#public-navigation-links').getByRole('button',{name:'مقاصد سفر',exact:true})).toBeHidden();
});
