import Link from 'next/link';
import {redirect,notFound} from 'next/navigation';
import {requireRole} from '../../../../lib/auth/guards';
import {serviceReviews} from '../../../../modules/ratings/runtime';
import {HideReviewForm} from '../../../../components/ratings/review-form';
import {hideServiceReview} from '../../account/service-reviews/actions';
import {pageMetadata} from '../../../../modules/seo/metadata';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/admin/service-reviews','مدیریت نظرات خدمات');
export default async function ServiceReviewQueue({searchParams}:{searchParams:Promise<{after?:string|string[]}>}){
 const actor=await requireRole('Admin').catch(error=>{if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')notFound();throw error;});const {after}=await searchParams;if(after!==undefined&&(typeof after!=='string'||!after||after.length>120))notFound();
 const page=await serviceReviews.adminQueue(actor.id,after?{afterId:after}:{});
 return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت نظرات خدمات</h1><p className="mt-5 leading-8">نظرها فوری منتشر می‌شوند، با برچسب تجربهٔ تأییدنشده. پنهان‌سازی به معنی حذف سابقه نیست و علت مدیریت خصوصی می‌ماند.</p>{page.items.length===0&&<p className="mt-8">نظری برای نمایش در این صفحه وجود ندارد.</p>}{page.items.map(review=><article key={`${review.id}-${review.version}`} className="surface-card mt-6 p-6"><h2 className="text-xl font-bold">{review.publication?.title??'خدمت خارج از انتشار'}</h2><p className="mt-3">امتیاز {new Intl.NumberFormat('fa-IR').format(review.score)} از ۵ · {review.visibility==='HIDDEN'?'پنهان‌شده':'منتشرشده'} · تجربهٔ تأییدنشده</p><p className="mt-4 whitespace-pre-wrap break-words leading-8">{review.body??'بدون متن'}</p>{review.visibility!=='HIDDEN'&&<HideReviewForm action={hideServiceReview.bind(null,review.id,review.version)}/>}</article>)}{page.nextAfterId&&<Link href={`?after=${encodeURIComponent(page.nextAfterId)}`} className="mt-7 inline-block underline">صفحهٔ بعد</Link>}</main>;
}
