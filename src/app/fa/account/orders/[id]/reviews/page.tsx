import Link from 'next/link';
import {notFound} from 'next/navigation';
import {accountOwner,accountReadError} from '../../../../../../modules/account/owner';
import {productRatings} from '../../../../../../modules/ratings/runtime';
import {ReviewForm} from '../../../../../../components/ratings/review-form';
import {createPurchaseReview} from '../../../reviews/actions';
import {pageMetadata} from '../../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/account/orders','نظر دربارهٔ خرید');
export default async function PurchaseReviews({params}:{params:Promise<{id:string}>}){
 const actor=await accountOwner(),{id}=await params;const purchase=await productRatings.purchase(actor.id,id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();return accountReadError(error);});
 return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">نظر دربارهٔ این خرید</h1><p className="mt-4 break-all" dir="ltr">{purchase.number}</p>{purchase.entries.map(entry=><section key={entry.productId} className="surface-card mt-6 p-6"><h2 className="text-2xl font-bold">{entry.title}</h2>{entry.review?<><p role="status" className="mt-4">نظر این خرید ثبت شده است.</p><Link href={`/fa/account/reviews/${entry.review.id}`} className="mt-4 inline-block underline">ویرایش نظر و تاریخچه</Link></>:entry.canCreate?<ReviewForm action={createPurchaseReview.bind(null,id,entry.productId)}/>:<p className="mt-4 leading-8">{entry.reason==='NOT_DELIVERED'?'پس از ثبت تحویل واقعی این کالا، امکان نوشتن نظر فراهم می‌شود.':'ثبت نظر جدید برای این کالا در دسترس نیست؛ جوولی امتیاز عمومی کاربران ندارد و محصول باید منتشرشده باشد.'}</p>}</section>)}<Link href={`/fa/account/orders/${encodeURIComponent(id)}`} className="mt-8 inline-block underline">بازگشت به رسید سفارش</Link></main>;
}
