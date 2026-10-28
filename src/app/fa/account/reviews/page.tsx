import Link from 'next/link';
import {notFound} from 'next/navigation';
import {accountOwner,accountReadError} from '../../../../modules/account/owner';
import {productRatings} from '../../../../modules/ratings/runtime';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/account/reviews','نظرهای من');
export default async function MyReviews({searchParams}:{searchParams:Promise<{after?:string|string[]}>}){
 const actor=await accountOwner(),{after}=await searchParams;if(after!==undefined&&(typeof after!=='string'||after.length>120||!after))notFound();
 const page=await productRatings.listOwn(actor.id,after?{afterId:after}:{}).catch(accountReadError);
 return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">نظرهای من</h1><p className="mt-5 leading-8">هر خرید نظر مستقلی دارد. می‌توانید نظر و امتیاز خود را بدون محدودیت زمانی ویرایش کنید؛ تاریخچه برای شما محفوظ است.</p><Link href="/fa/account/orders" className="mt-5 inline-block underline">ثبت نظر از سفارش تحویل‌شده</Link>{page.items.length===0&&<p role="status" className="mt-8">در این صفحه نظری ثبت نشده است.</p>}<ul className="mt-7 grid gap-4">{page.items.map(review=><li key={review.id} className="surface-card p-6"><h2 className="text-xl font-bold">{review.title}</h2><p className="mt-3">امتیاز {new Intl.NumberFormat('fa-IR').format(review.score)} از ۵ · {review.visibility==='HIDDEN'?'پنهان‌شده':review.visibility==='PUBLISHED'?'منتشرشده':'وضعیت انتشار قدیمی نامشخص'}</p><Link href={`/fa/account/reviews/${review.id}`} className="mt-4 inline-block underline">ویرایش نظر و تاریخچه</Link></li>)}</ul>{page.nextAfterId&&<Link href={`/fa/account/reviews?after=${encodeURIComponent(page.nextAfterId)}`} className="mt-7 inline-block underline">صفحهٔ بعد</Link>}<Link href="/fa/account" className="ms-5 mt-7 inline-block underline">حساب من</Link></main>;
}
