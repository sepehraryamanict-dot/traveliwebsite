import {randomUUID} from 'node:crypto';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {requireUser} from '../../../lib/auth/guards';
import {physicalCheckout} from '../../../modules/commerce/infrastructure/checkout-runtime';
import {CheckoutForm} from '../../../components/commerce/checkout-form';
import {pageMetadata} from '../../../modules/seo/metadata';
import {formatProductPrice} from '../../../modules/seo/product-data';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/checkout','مرور و ثبت سفارش');
export default async function Checkout(){
 let review;let message='';
 try{const user=await requireUser();review=await physicalCheckout().review(user.id);}
 catch(error){const code=error instanceof Error?error.message:'';if(code==='AUTH_REQUIRED')redirect('/fa/login');message=code==='EMPTY_CART'?'سبد شما خالی است':code==='LOCAL_PAYMENT_DISABLED'?'ثبت سفارش آزمایشی در این محیط فعال نیست.':['NOT_SELLABLE','INSUFFICIENT_STOCK'].includes(code)?'قیمت یا موجودی بعضی کالاها قابل تأیید نیست. سبد را بررسی کنید.':'مرور سفارش موقتاً در دسترس نیست.';if(!['EMPTY_CART','LOCAL_PAYMENT_DISABLED','NOT_SELLABLE','INSUFFICIENT_STOCK'].includes(code))logEvent('error','physical_checkout.review_failed',{requestId:correlationId(null)});}
 return <main className="mx-auto max-w-6xl px-6 py-12"><header className="surface-card bg-primary/10 p-8"><h1 className="text-3xl font-bold sm:text-4xl">مرور و ثبت سفارش</h1><p className="mt-5 leading-8 text-muted">قیمت و موجودی پیش از ثبت دوباره بررسی می‌شوند. افزودن به سبد به‌تنهایی کالا را رزرو نمی‌کند.</p></header>{!review?<section className="surface-card mt-8 p-8"><h2 className="text-xl font-bold">{message}</h2><Link href="/fa/cart" className="button-primary mt-6">بازگشت به سبد</Link></section>:<div className="mt-8 grid items-start gap-8 lg:grid-cols-2"><section className="surface-card min-w-0 p-6 sm:p-8"><h2 className="text-2xl font-bold">خلاصه سفارش</h2><ul className="mt-6 grid gap-4">{review.quote.lines.map(line=><li key={line.productId} className="rounded-xl border border-line p-4"><p className="break-words font-bold">{line.title}</p><p className="mt-2">تعداد: {line.quantity}</p><p className="mt-2">{formatProductPrice(line.lineTotalMinor,review.quote.currency)}</p></li>)}</ul><dl className="mt-6 grid gap-4">{[['جمع کالاها',review.quote.subtotalMinor],['مالیات آزمایشی',review.quote.taxMinor],['ارسال آزمایشی',review.quote.shippingMinor],['مبلغ نهایی آزمایشی',review.quote.amountMinor]].map(([label,value])=><div key={label} className="flex flex-wrap justify-between gap-3"><dt>{label}</dt><dd className="font-bold">{formatProductPrice(value,review.quote.currency)}</dd></div>)}</dl><p className="mt-6 rounded-xl bg-accent/20 p-4 leading-8">تعرفه‌های این محیط برای آزمون هستند. فروش واقعی پس از تصویب شرایط ارسال، مالیات و بازپرداخت فعال می‌شود.</p><Link href="/fa/cart" className="mt-6 inline-block underline">ویرایش سبد</Link></section><CheckoutForm cartVersion={review.cartVersion} digest={review.digest} requestKey={randomUUID()}/></div>}</main>;
}
