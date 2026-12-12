import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const output='docs/implementation/journey-library-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
const errors=[];
const page=await browser.newPage();
page.on('pageerror',error=>errors.push(error.message));
const results=[];
for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
 await page.setViewportSize({width,height});
 const response=await page.goto('http://127.0.0.1:3000/fa/journeys',{waitUntil:'networkidle'});
 await page.screenshot({path:`${output}/${name}.png`,fullPage:true});
 results.push({name,status:response.status(),h1:await page.locator('h1').innerText(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),books:await page.locator('a[href^="/fa/journeys/"]').count()});
}
const book=page.locator('a[href^="/fa/journeys/"]').first();
if(await book.count()){
 await book.click();await page.waitForURL('**/fa/journeys/*');
 await page.locator('#notebook-text').waitFor();
 results.push({reader:true,title:await page.locator('h1').innerText(),text:await page.locator('#narrative-body').innerText()});
 await page.screenshot({path:`${output}/reader.png`,fullPage:true});
 await page.getByRole('link',{name:'بستن دفتر و بازگشت به قفسه'}).click();
 await page.waitForURL('**/fa/journeys#book-*');
 results.push({closed:true});
}
console.log(JSON.stringify({results,errors},null,2));
await browser.close();
if(errors.length||results.some(result=>result.overflow||result.status&&result.status!==200))process.exitCode=1;
