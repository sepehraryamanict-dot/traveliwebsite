import Link from 'next/link';
import {redirect} from 'next/navigation';
import {requireRole} from '../../../../lib/auth/guards';
import {orderOperations} from '../../../../modules/commerce/infrastructure/operations-runtime';
import {operationLabel} from '../../../../modules/commerce/application/operations-copy';
import {physicalOrderStatus} from '../../../../modules/commerce/application/order-copy';
import {formatProductPrice} from '../../../../modules/seo/product-data';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/admin/orders','مدیریت سفارش‌ها');
export default async function AdminOrders({searchParams}:{searchParams:Promise<{q?:string}>}){
 let actor;try{actor=await requireRole('Admin');}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return <main className="mx-auto max-w-6xl px-6 py-12"><h1 className="text-2xl font-bold">دسترسی به مدیریت سفارش‌ها ندارید.</h1></main>;}
 const {q=''}=await searchParams;let rows;try{rows=await orderOperations.adminList(actor.id,q);}catch{return <main className="p-8"><h1>فهرست سفارش‌ها موقتاً در دسترس نیست.</h1></main>;}
 return <main className="mx-auto max-w-6xl px-6 py-12"><header className="surface-card bg-primary/10 p-8"><h1 className="text-3xl font-bold">مدیریت سفارش‌ها</h1><p className="mt-4 leading-8 text-muted">۱۰۰ سفارش آخر نمایش داده می‌شود. برای سفارش قدیمی‌تر، شمارهٔ کامل رسید را جست‌وجو کنید. پرداخت و بازپرداخت این محیط آزمایشی‌اند.</p><form className="mt-6 flex flex-wrap items-end gap-3"><label className="grid flex-1 gap-2">شمارهٔ کامل سفارش<input name="q" defaultValue={q} maxLength={120} dir="ltr" className="min-w-0 rounded-xl border border-line bg-white px-4 py-3"/></label><button className="button-primary">جست‌وجوی سفارش</button></form></header><section className="mt-8 grid gap-5" aria-label="سفارش‌های ثبت‌شده">{rows.length?rows.map(row=><article key={row.id} className="surface-card min-w-0 p-6"><Link href={`/fa/admin/orders/${row.id}`} className="break-all font-bold underline" dir="ltr">{row.number}</Link><p className="mt-4">{physicalOrderStatus(row.status)} — {formatProductPrice(row.amountMinor,row.currency)}</p>{row.operation&&<p className="mt-3">{operationLabel(row.operation.fulfillment)}</p>}{row.refund&&<p className="mt-3">{operationLabel(row.refund.status)}</p>}{row.paymentStatus==='REFUND_REQUIRED'&&row.refund?.status!=='SUCCEEDED'&&<p className="mt-3 rounded-xl bg-accent/20 p-3">نیازمند بررسی بازپرداخت</p>}</article>):<p className="surface-card p-8">سفارشی برای نمایش نیست.</p>}</section></main>;
}
