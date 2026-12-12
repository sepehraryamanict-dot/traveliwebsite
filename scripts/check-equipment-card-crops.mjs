import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {chromium,expect as baseExpect} from '@playwright/test';

const expect=baseExpect.configure({timeout:20000});
const output=new URL('../docs/implementation/equipment-card-crop-qa/',import.meta.url);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1536,height:1000}});
page.setDefaultNavigationTimeout(60000);
const errors=[];page.on('pageerror',error=>errors.push(error.message));
const results=[];
try{
 await page.goto('http://127.0.0.1:3000/fa/travel-shop',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>document.fonts.ready);
 for(const width of [1536,1024,768,390,320]){
  await page.setViewportSize({width,height:1000});
  for(const theme of ['light','dark']){
   if(await page.locator('[data-equipment-theme]').getAttribute('data-equipment-theme')!==theme)await page.locator('.travel-theme-toggle').click();
   await expect(page.locator('[data-equipment-theme]')).toHaveAttribute('data-equipment-theme',theme);
   for(const name of ['sleep','cooking','hydration','weather','packing']){
    const section=page.locator(`#equipment-${name}`);await section.scrollIntoViewIfNeeded();
    const state=await section.evaluate(element=>{
     const card=element.querySelector('a'),copy=element.querySelector('.equipment-sleep-copy'),text=copy.querySelector('div'),heading=text.querySelector('h2'),art=element.querySelector('svg'),mask=art.querySelector('mask');
     const style=getComputedStyle(card),copyStyle=getComputedStyle(copy),headingStyle=getComputedStyle(heading),textStyle=getComputedStyle(text);
     const link=copy.querySelector('.equipment-sleep-link');
     const sample=art.classList.contains('equipment-packing-scene')?[1050,100]:[1050,170];
     const point=new DOMPoint(...sample).matrixTransform(art.getScreenCTM());
     return {background:style.backgroundColor,border:style.borderTopWidth,radius:style.borderTopLeftRadius,copyBackground:copyStyle.backgroundColor,titleColor:headingStyle.color,subtitleColor:getComputedStyle(text.querySelector('p')).color,ctaColor:getComputedStyle(link).color,arrowBackground:getComputedStyle(link.querySelector('svg')).backgroundColor,asset:art.querySelector(':scope >g>image')?.getAttribute('href'),hairMatte:art.querySelector('feImage')?.getAttribute('href'),font:headingStyle.fontFamily,fontLoaded:document.fonts.check('700 24px Vazirmatn'),align:headingStyle.textAlign,divider:textStyle.borderLeftWidth,gap:parseFloat(textStyle.paddingLeft),clipped:copy.scrollWidth>copy.clientWidth,overflow:document.documentElement.scrollWidth>innerWidth,mask:!!mask,sample:{x:Math.round(point.x),y:Math.round(point.y)},pageBackground:getComputedStyle(document.querySelector('.storefront--travel')).backgroundColor};
    });
    const day=theme==='light';
    assert.equal(state.background,day?'rgb(17, 26, 32)':'rgba(0, 0, 0, 0)');assert.equal(state.copyBackground,'rgba(0, 0, 0, 0)');assert.equal(state.border,'1px');
    if(day){assert.equal(state.titleColor,'rgb(255, 255, 255)');assert.equal(state.subtitleColor,'rgb(255, 255, 255)');assert.equal(state.ctaColor,'rgb(94, 230, 237)');assert.equal(state.arrowBackground,'rgb(215, 245, 27)');}
    if(!day){assert.equal(state.titleColor,'rgb(243, 247, 248)');assert.equal(state.subtitleColor,'rgb(173, 190, 200)');assert.equal(state.ctaColor,'rgb(94, 230, 237)');assert.equal(state.arrowBackground,'rgba(0, 0, 0, 0)');}
    assert.equal(state.radius,'15px');
    if(name==='weather'||name==='hydration'){assert(state.asset.endsWith(`eli-${name}-card-approved-v2.webp`));assert(state.hairMatte.endsWith(`eli-${name}-hair-matte-${name==='hydration'?'v2':'v1'}.svg`));}
    if(name==='cooking'){assert(state.asset.endsWith('eli-cooking-card-approved-v1.webp'));assert.equal(state.hairMatte,undefined);}
    if(name==='sleep'){assert(state.asset.endsWith('eli-sleep-card-approved-v1.webp'));assert.equal(state.hairMatte,undefined);}
    assert(state.font.includes('Vazirmatn')&&state.fontLoaded);assert.equal(state.align,'left');assert.equal(state.divider,'1px');assert(state.gap<=12);
    assert.equal(state.clipped,false,`${name}/${width}/${theme}: text clipping`);assert.equal(state.overflow,false);assert(state.mask);
    if(width===1536&&['hydration','weather','packing'].includes(name)){
     const {data,info}=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
     const {x,y}=state.sample;assert(x>=0&&x<info.width&&y>=0&&y<info.height);
     const actual=Array.from(data.subarray((y*info.width+x)*3,(y*info.width+x)*3+3));
     const expected=state.pageBackground.match(/\d+/g).slice(0,3).map(Number);
     assert(actual.every((value,index)=>Math.abs(value-expected[index])<=3),`${name}/${theme}: margin ${actual} differs from page ${expected}`);
     state.marginPixel=actual;
    }
    if(width===1536||width===390)await section.screenshot({path:fileURLToPath(new URL(`${name}-${width}-${theme}.png`,output))});
    results.push({name,width,theme,...state});
   }
  }
 }
 assert.deepEqual(errors,[]);
 await writeFile(new URL('results.json',output),JSON.stringify({checks:results.length,errors,results},null,2));
 console.log(JSON.stringify({checks:results.length,errors,transparency:'page-color pixel checks passed',typography:'Vazirmatn, left-aligned, 10–12px from divider',viewports:[1536,1024,768,390,320]}));
}finally{await browser.close();}
