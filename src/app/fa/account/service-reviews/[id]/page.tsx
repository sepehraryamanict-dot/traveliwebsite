import Link from 'next/link';
import {notFound} from 'next/navigation';
import {accountOwner,accountReadError} from '../../../../../modules/account/owner';
import {serviceReviews} from '../../../../../modules/ratings/runtime';
import {ReviewForm} from '../../../../../components/ratings/review-form';
import {editServiceReview} from '../actions';
import {pageMetadata} from '../../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/account/service-reviews','ویرایش نظر خدمت');
export default async function EditServiceReview({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{after?:string|string[]}>}){
 const actor=await accountOwner(),{id}=await params,{after}=await searchParams;if(!id||id.length>120||after!==undefined&&(typeof after!=='string'||!/^\d{1,10}$/.test(after)||Number(after)>2147483646))notFound();
 const review=await serviceReviews.own(actor.id,id).catch(error=>{if(error instanceof Error&&error.message==='NOT_FOUND')notFound();return accountReadError(error);});
 const history=await serviceReviews.history(actor.id,id,{afterVersion:after?Number(after):0,limit:20}).catch(accountReadError);
 return <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="text-3xl font-bold">نظر شما دربارهٔ {review.publication?.title??'خدمت خارج از انتشار'}</h1><p className="mt-4">تجربهٔ تأییدنشده · یک نظر قابل‌ویرایش برای این خدمت</p>{review.visibility==='HIDDEN'&&<p className="mt-5 rounded-xl bg-accent/20 p-4">نظر پنهان شده است؛ ویرایش شما آن را بازنشر نمی‌کند.</p>}{!review.publication&&<p className="mt-4">این خدمت اکنون عمومی نیست؛ ویرایش سابقهٔ شما آن را عمومی نمی‌کند.</p>}<ReviewForm key={review.version} action={editServiceReview.bind(null,id,review.version)} context="service" version={review.version} score={review.score} body={review.body} label="ذخیرهٔ ویرایش نظر"/><section className="mt-10"><h2 className="text-2xl font-bold">تاریخچهٔ خصوصی نظر</h2><ol className="mt-5 grid gap-4">{history.items.map(row=><li key={row.version} className="surface-card p-5"><p className="font-bold">نسخهٔ {new Intl.NumberFormat('fa-IR').format(row.version)} · امتیاز {new Intl.NumberFormat('fa-IR').format(row.score)} از ۵ · {row.kind==='HIDE'?'پنهان‌سازی مدیر':row.kind==='BASELINE'?'ثبت اولیه':'ویرایش'}</p><p className="mt-3 whitespace-pre-wrap break-words leading-8">{row.body??'بدون متن'}</p></li>)}</ol>{history.nextAfterVersion!==null&&<Link href={`?after=${history.nextAfterVersion}`} className="mt-5 inline-block underline">ادامهٔ تاریخچه</Link>}</section><Link href="/fa/account/service-reviews" className="mt-8 inline-block underline">همهٔ نظرهای خدمات من</Link></main>;
}
