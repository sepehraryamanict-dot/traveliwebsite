import Link from 'next/link';
import type {SupplyRow} from '../../modules/partners/infrastructure/ui';
import {ActionForm} from './forms';
import {stateLabels} from './shared';
type Target={kind:SupplyRow['kind'];id:string;revisionId:string;title:string};
export function SupplyCard({supply:l,targets,isEli}:{supply:SupplyRow;targets:Target[];isEli:boolean}){
 const candidate=l.candidate&&typeof l.candidate==='object'?l.candidate as Record<string,unknown>:{};
 const path=l.kind==='PRODUCT'?'products':l.kind==='TOUR'?'tours':'stays';
 return <article className="surface-card my-6 min-w-0 p-5">
  <h3 className="font-bold">عرضهٔ {l.kind} — {stateLabels[l.state]??l.state}</h3>
  <p className="my-3 break-all text-sm">نسخهٔ عرضه: {l.currentRevisionId}</p>
  <p className="my-3 break-all text-sm">کاندیدای هدف، نه الزاماً قابل مشاهده: {l.productRevisionId??l.contentRevisionId??l.accommodationRevisionId}</p>
  <p className="break-all text-sm">نسخهٔ عمومی قبلی: {l.publishedRevisionId??'ندارد'}</p>
  <section aria-label="مشخصات نسخهٔ کاندیدا" className="my-6 rounded-xl border border-line p-4">
   <h4 className="font-bold">اطلاعات دقیق نسخهٔ مورد تصمیم</h4>
   <p className="my-3">عنوان: {String(candidate.title??'ثبت نشده')}</p>
   {candidate.priceMinor!==undefined&&<p>قیمت پایهٔ پیشنهادی این نسخه: {String(candidate.priceMinor)} {String(candidate.currency??'')}</p>}
   {candidate.mediaId!==undefined&&<p className="my-3 break-all">شناسهٔ رسانهٔ همین نسخه: {String(candidate.mediaId)}</p>}
   {candidate.seedOnly===true&&<p className="my-3 font-bold">این قلم دادهٔ نمونهٔ توسعه است و محصول واقعی نیست.</p>}
   <details className="my-4"><summary className="cursor-pointer font-bold">مشاهدهٔ کامل snapshot ثابت</summary><pre dir="ltr" className="mt-4 max-h-96 max-w-full overflow-auto whitespace-pre-wrap break-all text-left text-sm">{JSON.stringify(candidate,null,2)}</pre></details>
   <Link href={`/fa/admin/${path}/${l.targetId}`} className="underline">مقایسه با پروندهٔ جاری هدف</Link>
   <p className="mt-3 text-sm leading-8">پروندهٔ جاری ممکن است ویرایش جدیدتری داشته باشد؛ تصمیم این فرم فقط برای snapshot و شناسهٔ بالا ثبت می‌شود. تغییر مؤثر، تأیید تازه می‌خواهد.</p>
  </section>
  {l.state==='DRAFT'&&isEli&&<ActionForm intent="listingApprove" id={l.id} version={l.version} revisionId={l.currentRevisionId} label="تأیید نسخهٔ عرضه توسط الی" reason><label>پایان اعتبار اختیاری (UTC؛ YYYY-MM-DDTHH:mm:ssZ)<input name="expiresAt" className="field-input" dir="ltr" placeholder="بدون مهلت پیش‌فرض"/></label></ActionForm>}
  {l.state==='APPROVED'&&<ActionForm intent="listingPublish" id={l.id} version={l.version} label="انتشار عرضهٔ مصوب"/>}
  {(l.publishedRevisionId||['APPROVED','PUBLISHED'].includes(l.state))&&<ActionForm intent="listingRevoke" id={l.id} version={l.version} label="ابطال تأیید عرضه" reason/>}
  <ActionForm intent="prepare" id={l.partnerId} version={l.version} label="آماده‌سازی نسخهٔ جایگزین"><label>نسخهٔ جاری همان هدف<select name="targetChoice" required className="field-input"><option value="">انتخاب کنید</option>{targets.filter(t=>t.kind===l.kind&&t.id===l.targetId).map(t=><option key={t.id} value={JSON.stringify({kind:t.kind,id:t.id,revisionId:t.revisionId})}>{t.title} — {t.revisionId}</option>)}</select></label></ActionForm>
 </article>;
}
