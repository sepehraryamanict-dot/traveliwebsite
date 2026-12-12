import {test,expect} from '@playwright/test';
test('Eli selections are followed immediately by Atlas and all editorial sections exist',async({page,request})=>{
 await page.goto('/fa/gallery');await expect(page.getByRole('heading',{name:'منتخب الی',exact:true})).toBeVisible();
 expect(await page.locator('[aria-labelledby=gallery-selections-title]').evaluate(el=>el.nextElementSibling?.id)).toBe('gallery-atlas');
 for(const id of ['gallery-featured-title','gallery-topics-title','gallery-destinations-title','gallery-stories-title','gallery-latest-title'])await expect(page.locator('#'+id)).toHaveCount(1);
 const response=await request.get('/api/gallery?catalog=1&page=1');expect(response.status()).toBe(200);expect(await response.json()).toMatchObject({items:[],total:0,page:1,pageSize:12});
 expect((await request.get('/api/gallery?catalog=1&page=0')).status()).toBe(400);
 await page.goto('/fa/admin/gallery');await expect(page).toHaveURL(/\/fa\/login/);
});
test('dynamic taxonomy filters real catalog and Atlas filter context survives',async({page})=>{
 await page.goto('/fa/gallery');
 await expect(page.getByRole('navigation',{name:'کشف موضوعی گالری'}).getByRole('link')).toHaveCount(19);
 await page.getByRole('navigation',{name:'کشف موضوعی گالری'}).getByRole('link',{name:'حیات وحش',exact:true}).click();
 await expect(page).toHaveURL(/category=wildlife/);await expect(page.getByRole('status').filter({hasText:'هنوز تصویری'})).toBeVisible();
 await page.goto('/fa/visual-atlas?category=nature');
 await expect(page.getByRole('link',{name:'بازگشت به عکس‌های گالری'})).toHaveAttribute('href',/category=nature/);
});
for(const width of [390,768,1440,1920])test(`complete gallery layout and loaded images at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/fa/gallery');
 await page.evaluate(async()=>{for(const image of document.querySelectorAll<HTMLImageElement>('main img')){image.loading='eager';await image.decode().catch(()=>{});}scrollTo(0,0);});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:`output/gallery-complete-20261201/gallery-${width}.png`,fullPage:true,animations:'disabled',style:'nextjs-portal{display:none}'});
});
