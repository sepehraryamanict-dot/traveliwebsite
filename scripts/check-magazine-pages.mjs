import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const output='docs/implementation/magazine-2026-12-09';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
const page=await browser.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
const results=[];
for(const route of ['journeys','experiences'])for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844],['narrow',320,800]]){
 await page.setViewportSize({width,height});
 const response=await page.goto(`http://127.0.0.1:3000/fa/${route}`,{waitUntil:'networkidle'});
 for(const picture of await page.locator('main img').all()){await picture.scrollIntoViewIfNeeded();await picture.evaluate(image=>image.decode().catch(()=>{}));}
 await page.evaluate(()=>scrollTo(0,0));
 await page.screenshot({path:`${output}/${route}-${name}.png`,fullPage:true});
 const brokenImages=await page.locator('main img').evaluateAll(images=>images.filter(image=>!image.complete||image.naturalWidth===0).map(image=>image.src));
 results.push({route,name,status:response.status(),h1:await page.locator('h1').allTextContents(),sections:await page.locator('main h2').allTextContents(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),brokenImages,photoSlots:await page.locator('[data-photo-slot],[data-experience-photo]').count()});
}
await page.getByLabel('جست‌وجو در عنوان و خلاصه').fill('جست‌وجوی آزمایشی');
await page.getByRole('button',{name:'پاک کردن فیلترها'}).click();
results.push({filterReset:(await page.getByLabel('جست‌وجو در عنوان و خلاصه').inputValue())===''});
await writeFile(`${output}/verification.json`,JSON.stringify({results,errors},null,2));
console.log(JSON.stringify({results,errors},null,2));
await browser.close();
if(errors.length||results.some(result=>result.overflow||result.brokenImages?.length||result.status&&result.status!==200||result.filterReset===false))process.exitCode=1;
