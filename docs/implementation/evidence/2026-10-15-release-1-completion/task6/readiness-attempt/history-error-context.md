# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: account.spec.ts >> older physical history is scoped, invalid cursors recover and mobile account stays within screen
- Location: tests\e2e\account.spec.ts:11:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('alert')
Expected substring: "نشانی صفحه معتبر نیست"
Error: strict mode violation: getByRole('alert') resolved to 2 elements:
    1) <p role="alert" class="mt-8">…</p> aka getByText('نشانی صفحه معتبر نیست. بازگشت به ابتدا')
    2) <div role="alert" aria-live="assertive" id="__next-route-announcer__"></div> aka locator('[id="__next-route-announcer__"]')

Call log:
  - Expect "toContainText" getByRole('alert') with timeout 15000ms
  - waiting for getByRole('alert')

```

# Test source

```ts
  1  | import {expect,test,type Page} from '@playwright/test';import {PrismaClient} from '@prisma/client';import {randomUUID} from 'node:crypto';import {mkdirSync} from 'node:fs';import {appOrigin} from './origin';
  2  | import {PhotoOffersRepository} from '../../src/modules/gallery/photo-offers';import {LocalOriginalStorage} from '../../src/modules/gallery/original-storage';import {PhotoCheckoutRepository} from '../../src/modules/commerce/infrastructure/photo-checkout';import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';import {LocalPaymentProvider} from '../../src/modules/payments/local';
  3  | const db=new PrismaClient(),prefix=`account-browser-${Date.now()}`;test.afterAll(()=>db.$disconnect());
  4  | async function register(page:Page,suffix:string){const email=`${prefix}-${suffix}@example.test`;await page.goto('/fa/register');await page.getByLabel('نام',{exact:true}).fill('مسافر حساب');await page.getByLabel('ایمیل',{exact:true}).fill(email);await page.getByLabel('رمز عبور',{exact:true}).fill('Account-browser-password-123');await page.getByRole('button',{name:'ثبت‌نام',exact:true}).click();await expect(page).toHaveURL(`${appOrigin}/fa`);return db.user.findUniqueOrThrow({where:{email}});}
  5  | test('unified account links membership profile paid photo library and privacy with private metadata',async({page})=>{
  6  |  await page.goto('/fa/account');await expect(page).toHaveURL(`${appOrigin}/fa/login`);const user=await register(page,'journey');
  7  |  const admin=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}}),source=await db.galleryItem.findUniqueOrThrow({where:{id:'public-sample'}});const item=await db.galleryItem.create({data:{id:`${prefix}-photo`,galleryId:source.galleryId,mediaId:source.mediaId,title:'تصویر حساب',publicPreview:'نمونه عمومی حساب',protectedBody:'PRIVATE_ACCOUNT_PHOTO'}});const offers=new PhotoOffersRepository(db,new LocalOriginalStorage(),'IRR');const original=await offers.registerOriginal(admin.id,'licensed/public-sample-original');let offer=await offers.create(admin.id,item.id,{title:'مجوز حساب آزمون',description:'نمونهٔ خصوصی آزمون حساب',licenseName:'مجوز نمونه',licenseVersion:'account-v1',terms:'این شرایط فقط برای دریافت فایل نمونهٔ محلی آزمون است و حق تصویر واقعی را منتقل نمی‌کند.',originalMediaId:original.id,currency:'IRR',priceMinor:'1000000'});for(const next of ['Review','Published'])offer=await offers.move(admin.id,offer.id,{next,expectedVersion:offer.version,reason:'Publish disposable account fixture'});const checkout=new PhotoCheckoutRepository(db,localCommercePolicy());const review=await checkout.review(user.id,offer.id);const order=await checkout.confirm(user.id,offer.id,{quoteDigest:review.digest,idempotencyKey:`${prefix}-photo-key`});const provider=new LocalPaymentProvider(process.env.AUTH_SECRET!);const event=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:'success'});await checkout.settle(provider,event.body,event.signature);
  8  |  await page.getByRole('navigation',{name:'ناوبری اصلی',exact:true}).getByRole('link',{name:'حساب من',exact:true}).click();await expect(page.getByRole('heading',{name:'حساب من',exact:true})).toBeVisible();await expect(page.locator('meta[name="robots"]')).toHaveCount(1);await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  9  |  const nav=page.getByRole('navigation',{name:'ناوبری حساب',exact:true});await nav.getByRole('link',{name:'مشخصات من',exact:true}).click();await page.getByLabel('نام نمایشی',{exact:true}).fill('مسافر با نام تازه');await page.getByRole('button',{name:'ذخیره نام نمایشی',exact:true}).click();await expect(page.getByRole('status')).toContainText('ذخیره شد');await page.reload();await expect(page.getByLabel('نام نمایشی',{exact:true})).toHaveValue('مسافر با نام تازه');await nav.getByRole('link',{name:'عضویت من',exact:true}).click();await expect(page.locator('main')).toContainText('گالری عمومی');await nav.getByRole('link',{name:'سفارش‌های کالا',exact:true}).click();await expect(page.locator('main')).toContainText('هنوز سفارشی ثبت نشده');await nav.getByRole('link',{name:'سفارش‌های عکس',exact:true}).click();await expect(page.locator('main')).toContainText('مجوز حساب آزمون');await nav.getByRole('link',{name:'مجوزهای من',exact:true}).click();await page.getByRole('link',{name:'مجوز حساب آزمون',exact:true}).click();const downloaded=page.waitForEvent('download');await page.getByRole('link',{name:'دریافت اصل نمونهٔ خریداری‌شده',exact:true}).click();await downloaded;await nav.getByRole('link',{name:'حریم خصوصی',exact:true}).click();await expect(page.getByRole('heading',{name:'حریم خصوصی حساب',exact:true})).toBeVisible();
  10 | });
  11 | test('older physical history is scoped, invalid cursors recover and mobile account stays within screen',async({page})=>{
  12 |  const user=await register(page,'history');const now=new Date();for(let i=0;i<22;i++){const id=randomUUID();await db.physicalOrder.create({data:{id,number:`TRV-${id}`,userId:user.id,idempotencyKey:id,requestHash:'fixture',snapshot:{lines:[]},shipping:{recipient:'مسافر آزمون',phone:'09123456789',city:'تهران',address:'خیابان آزمون پلاک یک',postalCode:'1234567890'},subtotalMinor:100n,taxMinor:0n,shippingMinor:0n,amountMinor:100n,currency:'IRR',policyVersion:'pagination-fixture',status:'CANCELED',provider:'local',providerReference:`local:${id}`,createdAt:now,expiresAt:new Date(now.getTime()+3600000)}});}
> 13 |  await page.goto('/fa/account/orders');await expect(page.locator('main li')).toHaveCount(20);const first=await page.locator('main li a').allTextContents();await page.getByRole('link',{name:'سفارش‌های قدیمی‌تر',exact:true}).click();await expect(page.locator('main li')).toHaveCount(2);expect((await page.locator('main li a').allTextContents()).some(number=>first.includes(number))).toBe(false);await page.goto('/fa/account/orders?cursor=invalid');await expect(page.getByRole('alert')).toContainText('نشانی صفحه معتبر نیست');await page.getByRole('link',{name:'بازگشت به ابتدا',exact:true}).click();await expect(page.locator('main li')).toHaveCount(20);await page.goto('/fa/account');await page.setViewportSize({width:390,height:844});await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.activeElement?.tagName)).toBe('A');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);mkdirSync('.local/acceptance',{recursive:true});await page.screenshot({path:'.local/acceptance/account-mobile.png',fullPage:true});
     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     ^ Error: expect(locator).toContainText(expected) failed
  14 | });
  15 | 
```