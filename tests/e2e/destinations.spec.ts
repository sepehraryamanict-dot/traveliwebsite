import {test,expect} from '@playwright/test';
test('public destination discovery, invalid recovery and local city journey',async({page})=>{
 await page.goto('/fa/destinations');await expect(page.getByRole('heading',{level:1})).toContainText('ایران و جهان');
 for(const title of ['مقاصد بکر طبیعت‌گردی','جاذبه‌های تاریخی','جاذبه‌های طبیعی','لوکیشن‌های عکاسی','مناسب این فصل','سفرهای کوتاه و آخرهفته','پیشنهاد تراولی'])await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
 await page.goto('/fa/destinations?country=../bad');await expect(page.getByRole('alert')).toContainText('نامعتبر');
 await page.route('https://tile.openstreetmap.org/**',route=>route.abort());await page.goto('/fa/destinations?view=map');await expect(page.getByRole('region',{name:'نقشه تعاملی مقاصد'})).toBeVisible();await expect(page.getByRole('button',{name:'جست‌وجوی مقاصد'})).toBeEnabled();
});
for (const width of [320,360,390,850,851,1100,1101,1199,1200,1320,1321,1366,1440,1650,1920]) test(`header and Home discovery remain usable at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:1000});
  await page.goto('/fa');
  await expect(page.locator('#discover-traveli article')).toHaveCount(3);
  await expect(page.locator('#discover-traveli').getByRole('link',{name:'انتخاب مقصد و نقشه'})).toHaveAttribute('href','/fa/destinations');
  const navigation = page.getByRole('navigation',{name:'ناوبری اصلی',exact:true});
  await expect(navigation.getByRole('navigation',{name:'خدمات کاربری',exact:true})).toBeVisible();
  const crest=await page.locator('.home-brand-crest').boundingBox(), brand=await navigation.getByRole('link',{name:'TRAVELI خانه',exact:true}).boundingBox();
  expect(crest).not.toBeNull(); expect(brand).not.toBeNull();
  expect(Math.abs(brand!.x+brand!.width/2-width/2)).toBeLessThan(1);
  expect(crest!.width/crest!.height).toBeCloseTo(280/76,2);
  let destinations;
  if(width<1200){
    await navigation.getByRole('button',{name:'باز کردن منو',exact:true}).click();
    destinations=page.locator('#public-navigation-links').getByRole('button',{name:'مقاصد سفر',exact:true});
  } else {
    destinations=page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true});
    const controls = await navigation.locator('#public-navigation-links > .public-nav-group > button, .public-home-secondary > .public-nav-group > button, .public-home-secondary > a, .public-utilities > a, .public-wordmark').evaluateAll(nodes => nodes.map(node => {const r=node.getBoundingClientRect();return {x:r.x,right:r.right,y:r.y,bottom:r.bottom,width:r.width,height:r.height};}).filter(r=>r.width>0&&r.height>0));
    for(let i=0;i<controls.length;i++) for(let j=i+1;j<controls.length;j++) {
      const a=controls[i],b=controls[j];
      expect(a.right<=b.x+.5||b.right<=a.x+.5||a.bottom<=b.y+.5||b.bottom<=a.y+.5).toBe(true);
    }
  }
  await expect(destinations).toBeVisible();
  await destinations.click();
  const panel=page.locator(width<1200?'#nav-destinations-mobile':'#nav-destinations-desktop');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link',{name:/^همه مقاصد/})).toHaveAttribute('href','/fa/destinations');
  await page.keyboard.press('Escape'); await expect(destinations).toBeFocused();
  if(width<1200){await page.keyboard.press('Escape');await expect(navigation.getByRole('button',{name:'باز کردن منو',exact:true})).toBeFocused();}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('expanding an open compact home menu restores the desktop controls without duplicate destination access',async({page})=>{
  await page.setViewportSize({width:1100,height:1000}); await page.goto('/fa');
  await page.getByRole('button',{name:'باز کردن منو',exact:true}).click();
  await page.setViewportSize({width:1440,height:1000});
  await expect(page.getByRole('button',{name:'بستن منو',exact:true})).toBeHidden();
  await expect(page.locator('#public-navigation-links').getByRole('button',{name:'مقاصد سفر',exact:true})).toBeHidden();
  const desktop=page.locator('.public-home-secondary').getByRole('button',{name:'مقاصد سفر',exact:true});
  await expect(desktop).toBeVisible(); await desktop.click(); await expect(page.locator('#nav-destinations-desktop')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
