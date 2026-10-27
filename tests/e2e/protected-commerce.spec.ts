import {test,expect,type Page} from '@playwright/test';
import {db} from '../../src/lib/db';
import {appOrigin} from './origin';
import {key,protectedSupplier,protectedBuyerPolicy,testProtectionPolicy,testAddress} from '../integration/protected-fixture';
import {ProtectedOrders} from '../../src/modules/commerce/infrastructure/partner-orders';
import {PhysicalCheckoutRepository} from '../../src/modules/commerce/infrastructure/checkout';
import {LocalPaymentProvider} from '../../src/modules/payments/local';
import {localCommercePolicy} from '../../src/modules/commerce/domain/checkout';
import {allocationBalances} from '../../src/modules/settlements/infrastructure/repository';

test.afterAll(()=>db.$disconnect());
const password='Protected-test-password-123';
async function register(page:Page,name:string){const email='protected-'+key()+'@example.test';expect((await page.request.post('/api/auth/sign-up/email',{headers:{origin:appOrigin},data:{name,email,password}})).ok()).toBe(true);return db.user.findUniqueOrThrow({where:{email}});}
async function login(page:Page,email:string,pass=password){expect((await page.request.post('/api/auth/sign-in/email',{headers:{origin:appOrigin},data:{email,password:pass}})).ok()).toBe(true);}
async function submit(page:Page,button:string,fill:Record<string,string>={},within?:ReturnType<Page['locator']>){
 const started=Date.now();
 const form=(within??page.locator('main')).locator('form').filter({has:page.getByRole('button',{name:button,exact:true})});
 await expect(form).toBeVisible();
 for(const [label,value] of Object.entries(fill))await form.getByLabel(label,{exact:true}).fill(value);
 if(await form.getByLabel('دلیل یا شاهد خصوصی',{exact:true}).count())await form.getByLabel('دلیل یا شاهد خصوصی',{exact:true}).fill('شاهد و تصمیم صرفاً آزمایشی و قابل پیگیری');
 const response=page.waitForResponse(r=>r.request().method()==='POST'&&!!r.request().headers()['next-action']);await form.getByRole('button',{name:button,exact:true}).click();const result=await response;expect(result.ok()).toBe(true);await result.finished();
 await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
 console.info(`Protected form ${button}: ${Date.now()-started}ms`);
}
test('two suppliers, partial shipments, buyer return, Finance refund and Eli payout use real role forms',async({page:buyer,browser})=>{
 const seller=await browser.newPage(),second=await browser.newPage(),admin=await browser.newPage(),eli=await browser.newPage();
 const buyerUser=await register(buyer,'خریدار بسته بی'),firstUser=await register(seller,'همکار اول'),secondUser=await register(second,'همکار دوم');
 const eliId=process.env.ELI_APPROVER_USER_ID!;
 const a=await protectedSupplier('100',{ownerUserId:firstUser.id,eliUserId:eliId}),b=await protectedSupplier('100',{ownerUserId:secondUser.id,eliUserId:eliId});
 const policy=await protectedBuyerPolicy({...testProtectionPolicy,objectionMs:1});
 const orders=new ProtectedOrders(db),lines=[{productId:a.product.id,quantity:2},{productId:b.product.id,quantity:1}],quote=await orders.review(buyerUser.id,lines,policy.policyId),order=await orders.confirmProtectedOrder(buyerUser.id,{lines,quoteDigest:quote.digest,requestKey:key(),shipping:testAddress},policy.policyId);
 const provider=new LocalPaymentProvider('TEST_ONLY-provider-secret-at-least-32-characters'),payment=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:'IRR',outcome:'success'});await new PhysicalCheckoutRepository(db,localCommercePolicy()).settle(provider,payment.body,payment.signature);
 const allocations=await db.$queryRaw<{id:string;partnerId:string}[]>`SELECT id,"partnerId" FROM "SellerAllocation" WHERE "orderId"=${order.id}`,aa=allocations.find(r=>r.partnerId===a.profile.id)!,bb=allocations.find(r=>r.partnerId===b.profile.id)!;
 const [line]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SellerAllocationLine" WHERE "allocationId"=${aa.id}`;
 expect((await second.goto(`/fa/account/partner/orders/${aa.id}`))!.status()).toBe(404);
 await seller.goto(`/fa/account/partner/orders/${aa.id}`);await submit(seller,'پذیرش سفارش');await expect(seller.locator('main')).toContainText('نشانی خصوصی این سفارش');
 await second.goto(`/fa/account/partner/orders/${bb.id}`);await submit(second,'رد سفارش با حفظ تعهد بازپرداخت');
 await expect(seller.locator('main')).not.toContainText(b.product.id);
 for(let n=1;n<=2;n++){
  const form=seller.locator('form').filter({has:seller.getByRole('button',{name:'ثبت مرسوله؛ در انتظار تأیید ارسال',exact:true})});
  await form.getByLabel('نام حمل‌کننده',{exact:true}).fill('TEST_ONLY');await form.getByLabel('کد رهگیری',{exact:true}).fill('TEST-PACK-'+n);await form.getByRole('spinbutton').fill('1');await submit(seller,'ثبت مرسوله؛ در انتظار تأیید ارسال');
 }
 await expect(seller.locator('main')).toContainText('رهگیری ثبت شده؛ ارسال تأیید نشده');
 await login(admin,'admin@example.test','Local-test-admin-password-123');await admin.goto('/fa/admin/fulfillment');
 const shipments=await db.$queryRaw<{id:string}[]>`SELECT id FROM "Fulfillment" WHERE "allocationId"=${aa.id} ORDER BY id`;
 for(const s of shipments){await submit(admin,'ثبت بررسی مستند حمل',{},admin.locator(`[data-shipment-id="${s.id}"]`));}
 await buyer.goto(`/fa/account/orders/${order.id}/issues`);
 for(const s of shipments){await submit(buyer,'تأیید دریافت این مرسوله',{},buyer.locator(`[data-shipment-id="${s.id}"]`));}
 const returnForm=buyer.locator('form').filter({has:buyer.getByRole('button',{name:'درخواست مرجوعی کالای تحویل‌شده',exact:true})});await returnForm.getByLabel('قلم درخواست').selectOption(line.id);await submit(buyer,'درخواست مرجوعی کالای تحویل‌شده');
 const [issue]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "ProtectedCase" WHERE "orderId"=${order.id} AND kind='RETURN'`;
 await seller.goto('/fa/account/partner/settlements');await submit(seller,'ثبت پاسخ یا اعتراض همکار');
 expect((await second.goto(`/fa/account/orders/${order.id}/issues`))!.status()).toBe(404);
 await second.goto('/fa/account/partner/settlements');await expect(second.getByRole('button',{name:'ثبت پاسخ یا اعتراض همکار',exact:true})).toHaveCount(0);
 await login(eli,'eli-protected@example.test');
 const adminUser=await db.user.findUniqueOrThrow({where:{email:'admin@example.test'}});
 expect((await admin.goto(`/fa/admin/disputes/${issue.id}`))!.url()).toContain('/fa/account');
 await eli.goto('/fa/admin/settlements');const financeForm=eli.locator('form').filter({has:eli.locator(`input[name="id"][value="${adminUser.id}"]`)});await financeForm.getByLabel('وضعیت مجوز').selectOption('true');await submit(eli,`اختیار مالی ${adminUser.name} — غیرفعال`);
 await admin.goto(`/fa/admin/disputes/${issue.id}`);await submit(admin,'پذیرش مستند درخواست');
 await buyer.reload();await submit(buyer,'ثبت رهگیری برگشت',{'حمل‌کننده':'TEST_ONLY','کد رهگیری برگشت':'TEST-RETURN-1'});
 await admin.reload();await submit(admin,'ثبت دریافت فیزیکی و قرنطینه');await submit(admin,'بررسی وجه و مجوز بازپرداخت');await submit(admin,'قرار دادن بازپرداخت در صف');await submit(admin,'اجرا یا تطبیق شبیه‌ساز بازپرداخت');
 await expect(admin.locator('main')).toContainText('بازپرداخت تأییدشدهٔ شبیه‌ساز');
 await buyer.goto(`/fa/account/orders/${order.id}/reviews`);await expect(buyer.locator('main')).not.toContainText('برای ثبت نظر، ابتدا');
 await eli.goto('/fa/admin/settlements');
 const dest=eli.locator('form').filter({has:eli.getByRole('button',{name:`ثبت مقصد آزمایشی همکار ${a.profile.id}`,exact:true})});await dest.getByLabel('مرجع مصنوعی مقصد، با پیشوند TEST_ONLY-').fill('TEST_ONLY-e2e-destination');await dest.getByLabel('عنوان پوشیدهٔ مقصد (بدون اطلاعات بانکی واقعی)').fill('مقصد آزمون');await submit(eli,`ثبت مقصد آزمایشی همکار ${a.profile.id}`);
 const release=eli.locator('article').filter({hasText:aa.id}).filter({has:eli.getByRole('button',{name:'بررسی و آزادسازی مطالبه',exact:true})});await submit(eli,'بررسی و آزادسازی مطالبه',{['مبلغ صحیح در واحد پایه IRR']:'40'},release);
 await seller.goto('/fa/account/partner/settlements');await submit(seller,'درخواست بررسی تسویه توسط الی',{'مبلغ صحیح در واحد پایه ارز':'40'});
 expect((await admin.goto('/fa/admin/settlements'))!.url()).toContain('/fa/account');
 await eli.reload();await submit(eli,'تأیید مستقل الی و رزرو مبلغ');await submit(eli,'اجرای شبیه‌ساز یا تطبیق نتیجه');await expect(eli.locator('main')).toContainText('نتیجه موفق شبیه‌ساز');
 expect(await allocationBalances(db,firstUser.id,aa.id)).toMatchObject({paidMinor:'40',inflightMinor:'0'});expect(await allocationBalances(db,secondUser.id,bb.id)).toMatchObject({paidMinor:'0'});
 await seller.setViewportSize({width:390,height:844});await seller.reload();expect(await seller.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await seller.screenshot({path:'.local/protected-B5-settlements-mobile.png',fullPage:true,caret:'initial'});
 await Promise.all([seller.close(),second.close(),admin.close(),eli.close()]);
});
