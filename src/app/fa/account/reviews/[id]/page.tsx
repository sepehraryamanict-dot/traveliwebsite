import Link from 'next/link';
import {notFound} from 'next/navigation';
import {accountOwner,accountReadError} from '../../../../../modules/account/owner';
import {productRatings} from '../../../../../modules/ratings/runtime';
import {ReviewForm} from '../../../../../components/ratings/review-form';
import {editPurchaseReview} from '../actions';
import {pageMetadata} from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/account/reviews','ویرایش نظر');
export default async function EditReview({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{after?:string|string[]}>}){
 const actor=await accountOwner(),{id}=await params,{after}=await searchParams;if(after!==undefined&&(typeof after!=='string'||!/^\d{1,10}$/.test(after)||Number(after)>2147483646))notFound();
 const review=await productRatings.own(actor.id,id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();return accountReadError(error);});
 const history=await productRatings.history(actor.id,id,{afterVersion:after?Number(after):0,limit:20}).catch(accountReadError);
 return <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="text-3xl font-bold">نظر شما دربارهٔ {review.title}</h1>{review.visibility==='HIDDEN'&&<p className="mt-5 rounded-xl bg-accent/20 p-4 leading-8">این نظر توسط مدیر پنهان شده است. ویرایش شما آن را دوباره منتشر نمی‌کند.</p>}{review.visibility===null&&<p className="mt-5">وضعیت انتشار این سابقهٔ قدیمی نامشخص است؛ ویرایش آن را خودکار منتشر نمی‌کند.</p>}<ReviewForm key={review.version} action={editPurchaseReview.bind(null,id,review.version)} version={review.version} score={review.score} body={review.body} label="ذخیرهٔ ویرایش نظر"/><section className="mt-10"><h2 className="text-2xl font-bold">تاریخچهٔ خصوصی نظر</h2>{history.items.length===0&&<p className="mt-4">هنوز ویرایشی ثبت نشده است. سابقهٔ قبل از ایجاد این قابلیت بازسازی نشده است.</p>}<ol className="mt-5 grid gap-4">{history.items.map(row=><li key={row.version} className="surface-card p-5"><p className="font-bold">نسخهٔ {new Intl.NumberFormat('fa-IR').format(row.version)} · امتیاز {new Intl.NumberFormat('fa-IR').format(row.score)} از ۵ · {row.kind==='BASELINE'?'وضعیت ثبت‌شده پیش از تغییر':row.kind==='HIDE'?'پنهان‌سازی مدیر':'ویرایش'}</p><p className="mt-3 whitespace-pre-wrap break-words leading-8">{row.body??'بدون متن'}</p></li>)}</ol>{history.nextAfterVersion!==null&&<Link href={`?after=${history.nextAfterVersion}`} className="mt-5 inline-block underline">ادامهٔ تاریخچه</Link>}</section><Link href="/fa/account/reviews" className="mt-8 inline-block underline">همهٔ نظرهای من</Link></main>;
}
