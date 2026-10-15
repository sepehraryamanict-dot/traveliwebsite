import Link from 'next/link';import {redirect} from 'next/navigation';
import {requireUser} from '../../../../lib/auth/guards';
import {physicalOrderReader} from '../../../../modules/commerce/infrastructure/checkout-runtime';
import {pageMetadata} from '../../../../modules/seo/metadata';
import {formatProductPrice} from '../../../../modules/seo/product-data';
import {physicalOrderStatus} from '../../../../modules/commerce/application/order-copy';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/account/orders','سفارش‌های من');
export default async function Orders({searchParams=Promise.resolve({})}:{searchParams?:Promise<{cursor?:string}>}={}){
 const user=await requireUser().catch(error=>{if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');throw error;});
 const result=await physicalOrderReader().page(user.id,(await searchParams).cursor).catch(error=>{if(error instanceof Error&&error.message==='INVALID_CURSOR')return null;throw error;});
 if(!result)return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-4xl font-bold">سفارش‌های من</h1><p role="alert" className="mt-8">نشانی صفحه معتبر نیست. <Link href="/fa/account/orders" className="underline">بازگشت به ابتدا</Link></p></main>;
 const orders=result.items;
 return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-4xl font-bold">سفارش‌های من</h1><p className="mt-5 leading-8 text-muted">سفارش کالا و رسید مبلغ ثبت‌شده را اینجا دنبال کنید.</p>{!orders.length?<section className="surface-card mt-8 p-8"><h2 className="text-xl font-bold">هنوز سفارشی ثبت نشده است</h2><Link href="/fa/cart" className="button-primary mt-6">دیدن سبد خرید</Link></section>:<ul className="mt-8 grid gap-6">{orders.map(order=><li key={order.id} className="surface-card min-w-0 p-6"><Link href={`/fa/account/orders/${order.id}`} className="break-all font-bold underline" dir="ltr">{order.number}</Link><p className="mt-4">{physicalOrderStatus(order.status)}</p><p className="mt-3">{formatProductPrice(order.amountMinor,order.currency)}</p></li>)}</ul>}{result.nextCursor&&<Link href={`/fa/account/orders?cursor=${encodeURIComponent(result.nextCursor)}`} className="button-primary mt-8">سفارش‌های قدیمی‌تر</Link>}</main>;
}
