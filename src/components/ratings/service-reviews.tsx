import Link from 'next/link';
import {requireUser} from '../../lib/auth/guards';
import {correlationId,logEvent} from '../../lib/observability/logging';
import {serviceReviews} from '../../modules/ratings/runtime';
import type {ServiceTarget,ServicePublicView,ServiceReviewView} from '../../modules/ratings/domain/service-types';
import {createServiceReview,editServiceReview} from '../../app/fa/account/service-reviews/actions';
import {ReviewForm} from './review-form';
import {ServiceReviewList} from './service-review-list';
function failure(){logEvent('error','service-review.public_read_failed',{requestId:correlationId(null)});}
export async function ServiceReviews({target}:{target:ServiceTarget}){
 const data=await serviceReviews.publicView(target).catch(()=>{failure();return {status:'unavailable'} as ServicePublicView;});
 if(data.status==='unavailable')return <ServiceReviewList data={data}/>;
 let own:ServiceReviewView|null=null,state:'ready'|'login'|'unavailable'='ready';
 try{
  const user=await requireUser();own=await serviceReviews.ownForTarget(user.id,target);
 }catch(error){
  if(error instanceof Error&&error.message==='AUTH_REQUIRED')state='login';
  else{failure();state='unavailable';}
 }
 const form=state==='login'?<Link href="/fa/login" className="button-primary">ورود برای ثبت نظر و امتیاز</Link>:state==='unavailable'?<p role="status">دریافت فرم نظر موقتاً ممکن نیست. کمی بعد دوباره تلاش کنید.</p>:own?<><h3 className="text-xl font-bold">ویرایش نظر شما</h3>{own.visibility==='HIDDEN'&&<p role="status" className="mt-4">نظر شما پنهان شده است؛ ویرایش آن باعث انتشار دوباره نمی‌شود.</p>}<ReviewForm key={own.version} context="service" action={editServiceReview.bind(null,own.id,own.version)} version={own.version} score={own.score} body={own.body} label="ویرایش نظر"/><Link href={`/fa/account/service-reviews/${own.id}`} className="mt-4 inline-block underline">تاریخچهٔ خصوصی نظر</Link></>:<ReviewForm context="service" action={createServiceReview.bind(null,target)}/>;
 return <><ServiceReviewList data={data}/><section aria-label="نظر شما دربارهٔ خدمت" className="surface-card mt-5 p-6 sm:p-8">{form}</section></>;
}
