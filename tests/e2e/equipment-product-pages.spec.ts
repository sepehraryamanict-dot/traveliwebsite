import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
test('product and comparison preserve real selection, gallery, tabs and themes on desktop and mobile',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('traveli-home-theme','dark'));
 await page.setViewportSize({width:1583,height:993});
 await page.goto('/fa/travel-shop/sample-tent');
 await expect(page.locator('#equipment-product-title')).toBeVisible();
 await expect(page.locator('.travel-shop-header')).toHaveCount(1);
 await expect(page.locator('.travel-shop-site-links a').first()).toHaveCSS('font-size','15px');
 await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme','dark');
 const hero=await page.locator('.equipment-product-grid').boundingBox();
 expect(hero?.y).toBeLessThan(190);
 expect(hero?.height).toBeLessThan(560);
 await expect(page.locator('.product-visual-detail')).toHaveCount(4);
 await expect.poll(()=>page.locator('.product-visual-detail-image img').evaluateAll(images=>images.every(i=>(i as HTMLImageElement).naturalWidth>0))).toBe(true);
 await page.screenshot({path:'.local/equipment-qa/product-desktop-dark.png',fullPage:true});
 await page.getByRole('button',{name:'نمای نزدیک پارچه و دوخت'}).click();
 await expect(page.locator('.product-technical-scene')).toHaveAttribute('data-detail-view','true');
 await page.getByRole('button',{name:'نمای محصول',exact:true}).click();
 await expect(page.locator('.product-technical-scene')).toHaveAttribute('data-detail-view','false');
 await page.getByRole('tab',{name:'توضیحات',exact:true}).click();
 await expect(page.getByRole('tab',{name:'توضیحات',exact:true})).toHaveAttribute('aria-selected','true');
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByRole('tab',{name:'نظرات کاربران'})).toHaveAttribute('aria-selected','true');
 await page.getByRole('tab',{name:'مشخصات فنی'}).click();
 await page.getByRole('button',{name:'فعال کردن حالت روز'}).click();
 await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme','light');
 await page.screenshot({path:'.local/equipment-qa/product-desktop-light.png',fullPage:true});
 await page.getByRole('link',{name:'مقایسه محصول',exact:true}).click();
 await expect(page).toHaveURL(/\/fa\/compare\?ids=/);
 const selectedUrl=page.url();
 await page.setViewportSize({width:1536,height:1024});
 await expect(page.locator('.equipment-comparison__product')).toHaveCount(1);
 await expect(page.locator('.travel-shop-header')).toHaveCount(1);
 await expect(page.getByLabel('فقط تفاوت‌ها')).toBeDisabled();
 await expect(page.getByRole('link',{name:'مشاهده محصول',exact:true})).toHaveAttribute('href','/fa/travel-shop/sample-tent');
 await page.getByRole('button',{name:'نمای نزدیک پارچه و دوخت'}).click();
 await expect(page.getByRole('button',{name:'بازگشت به نمای محصول'})).toBeVisible();
 await page.getByRole('button',{name:'بازگشت به نمای محصول'}).click();
 await expect(page.locator('.product-technical-scene')).toHaveAttribute('data-detail-view','false');
 if(await page.getByRole('button',{name:'فعال کردن حالت شب'}).count())await page.getByRole('button',{name:'فعال کردن حالت شب'}).click();
 await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme','dark');
 await page.screenshot({path:'.local/equipment-qa/compare-desktop-dark.png',fullPage:true});
 await page.getByRole('button',{name:'فعال کردن حالت روز'}).click();
 await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme','light');
 await page.screenshot({path:'.local/equipment-qa/compare-desktop-light.png',fullPage:true});
 await page.getByRole('link',{name:'پاک کردن مقایسه'}).click();
 await expect(page.locator('.equipment-comparison__product')).toHaveCount(0);
 const select=page.locator('.equipment-comparison__selection select');
 await expect(select.locator('option')).not.toHaveCount(1);
 await select.selectOption({index:1});
 await page.getByRole('button',{name:'افزودن به مقایسه',exact:true}).click();
 await expect(page.locator('.equipment-comparison__product')).toHaveCount(1);
 for(const route of ['/fa/travel-shop/sample-tent',selectedUrl]){
  await page.goto(route);
  await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme','dark');
  for(const width of [1280,768,390,320]){
   await page.setViewportSize({width,height:844});
   for(const mode of ['dark','light']){
    const current=await page.locator('.equipment-pages').getAttribute('data-equipment-theme');
    if(current!==mode)await page.locator('.travel-theme-toggle').click();
    await expect(page.locator('.equipment-pages')).toHaveAttribute('data-equipment-theme',mode);
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:`.local/equipment-qa/${route.includes('sample-tent')?'product':'compare'}-${width}-${mode}.png`,fullPage:true});
   }
  }
 }
 await page.goto('/fa/compare?ids=not-a-published-product');
 await expect(page.getByRole('alert')).toContainText('انتخاب‌ها قابل مقایسه نیستند');
 expect(errors).toEqual([]);
});

// Isolated UI fixture: exercises three columns without publishing fake catalog products.
test('three-product comparison filters differences and preserves compact gallery navigation',async({page})=>{
 const result=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{EquipmentComparison}from'./src/components/products/equipment-comparison';const items=[['alpha','اکسپدیشن ۵۵','۵۵ لیتر'],['beta','تریل ۴۵','۴۵ لیتر'],['gamma','آلپاین ۶۵','۶۵ لیتر']].map(([id,title,capacity])=>({product:{id,title,slug:id,storefront:'TRAVEL_SHOP',sku:id,categoryId:'backpacks',categorySlug:'backpacks',categoryName:'کوله‌پشتی',body:'داده آزمایشی کنترل رابط',currency:'IRR',priceMinor:id==='alpha'?'79900000':id==='beta'?'67900000':'98900000',seedOnly:true,publishedAt:new Date(),specifications:[{key:'وزن',value:id==='alpha'?'۱٫۷۸ کیلوگرم':id==='beta'?'۱٫۳ کیلوگرم':'۲٫۱ کیلوگرم'},{key:'ظرفیت',value:capacity},{key:'جنس پارچه',value:'نایلون ریپ‌استاپ'},{key:'ابعاد',value:'۷۵ × ۳۴ × ۲۸ سانتی‌متر'},{key:'سیستم پشتی',value:'ارگونومیک با تهویه'},{key:'کاور باران',value:'دارد'},{key:'مناسب برای',value:'پیمایش چندروزه'}]},availability:{canAdd:false,maxQuantity:0},rating:null,editorial:{status:'unavailable'}}));createRoot(document.getElementById('test-root')).render(<EquipmentComparison data={{status:'ready',items,candidates:[]}}/>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'test-framework-adapters',setup(builder){builder.onResolve({filter:/^next\/(link|image)$/},args=>({path:args.path,namespace:'framework'}));builder.onResolve({filter:/cart-forms$/},()=>({path:'cart',namespace:'framework'}));builder.onLoad({filter:/.*/,namespace:'framework'},args=>({contents:args.path==='next/link'?`import React from'react';export default function Link({href,children,...props}){return React.createElement('a',{...props,href},children)}`:args.path==='next/image'?`import React from'react';export default function Image({src,alt,fill,width,height}){return React.createElement('img',{src,alt,width:fill?undefined:width,height:fill?undefined:height,style:fill?{position:'absolute',inset:0,width:'100%',height:'100%'}:{}})}`:`import React from'react';export function AddCartForm(){return React.createElement('span',null,'کنترل خرید خارج از دامنه این آزمون')}`,loader:'js',resolveDir:process.cwd()}));}}]});
 for(const weight of [400,600,800])await page.route(`**/__equipment-font-${weight}.woff2`,async route=>route.fulfill({contentType:'font/woff2',body:await readFile(`node_modules/@fontsource/vazirmatn/files/vazirmatn-arabic-${weight}-normal.woff2`)}));
 const fontStyles=[400,600,800].map(weight=>`@font-face{font-family:Vazirmatn;src:url('/__equipment-font-${weight}.woff2') format('woff2');font-weight:${weight};font-style:normal;font-display:swap}`).join('');
 const styles=(await Promise.all(['travel-equipment.css','equipment-product.css','equipment-comparison.css'].map(file=>readFile(`src/app/${file}`,'utf8')))).join('\n');
 await page.route('**/__equipment-component-test',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html lang="fa" dir="rtl"><style>${fontStyles}*{box-sizing:border-box}h1,h2,h3,p,figure,dl,dd{margin:0}body{margin:0;font-family:Vazirmatn,Tahoma,sans-serif}a{color:inherit;text-decoration:none}button,input{font:inherit}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}${styles}</style><body><div class="storefront storefront--travel equipment-pages" data-equipment-theme="dark"><div id="test-root"></div></div><script>${result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script></body></html>`}));
 await page.setViewportSize({width:1536,height:1024});
 await page.goto('http://127.0.0.1:3000/__equipment-component-test');
 await expect(page.locator('.equipment-comparison__product')).toHaveCount(3);
 await page.evaluate(()=>document.fonts.ready);
 await expect.poll(()=>page.locator('.product-technical-image img').evaluateAll(images=>images.every(i=>(i as HTMLImageElement).naturalWidth>0))).toBe(true);
 await page.screenshot({path:'.local/equipment-qa/compare-three-product-fixture-all.png',fullPage:true});
 const before=await page.locator('.equipment-comparison__scroll tbody tr').count();
 await page.getByLabel('فقط تفاوت‌ها').check();
 await expect(page.getByLabel('فقط تفاوت‌ها')).toBeChecked();
 await expect.poll(()=>page.locator('.equipment-comparison__scroll tbody tr').count()).toBeLessThan(before);
 await expect(page.locator('.equipment-comparison__scroll tbody')).toContainText('ظرفیت');
 await page.screenshot({path:'.local/equipment-qa/compare-three-product-fixture-dark.png',fullPage:true});
 await page.locator('.equipment-comparison__supplement>summary').click();
 const supplementary=page.getByRole('region',{name:'ارزیابی‌ها و شرایط خرید محصولات'});
 await expect(supplementary.getByRole('rowheader',{name:'قیمت',exact:true})).toBeVisible();
 await expect(supplementary.getByRole('rowheader',{name:'دسته',exact:true})).toHaveCount(0);
 await page.getByLabel('فقط تفاوت‌ها').uncheck();
 await expect(page.locator('.equipment-comparison__scroll tbody tr')).toHaveCount(before);
 await page.locator('.equipment-comparison__supplement>summary').click();
 await page.getByRole('button',{name:'نمای نزدیک پارچه و دوخت'}).first().click();
 await page.getByRole('button',{name:'بازگشت به نمای محصول'}).click();
 await expect(page.locator('.product-visual-details')).toHaveCount(1);
 await page.setViewportSize({width:390,height:844});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const scroll=page.locator('.equipment-comparison__scroll');
 expect(await scroll.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
 await page.screenshot({path:'.local/equipment-qa/compare-three-product-fixture-mobile.png',fullPage:true});
});
