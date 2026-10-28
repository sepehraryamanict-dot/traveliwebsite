import Link from 'next/link';
import {PartnerShell,PartnerPager,PartnerUnavailable,safePage,stateLabels} from '../../../../components/partners/shared';
import {partnerStaff,partnerUI} from '../../../../modules/partners/application/page-access';
import {applicationInput} from '../../../../modules/partners/domain/validation';
export const dynamic='force-dynamic';export const metadata={title:'بررسی همکاری‌ها',robots:{index:false,follow:false}};
export default async function PartnersAdmin({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const staff=await partnerStaff(),ui=partnerUI();if(!await ui.ready())return <PartnerShell title="بررسی همکاری‌ها"><PartnerUnavailable/></PartnerShell>;
 const result=await ui.queue({userId:staff.user.id},safePage((await searchParams).page));
 return <PartnerShell title="بررسی همکاری‌ها"><p className="leading-8">ادمین بررسی و درخواست اصلاح می‌کند؛ تأیید نهایی همکاری و عرضه فقط توسط الی انجام می‌شود. تأیید به معنی انتشار یا اعطای نشان نیست.</p>{!staff.eliConfigured&&<p role="status" className="my-5 surface-card p-5">هویت حساب الی پیکربندی نشده است؛ تصمیم نهایی غیرفعال می‌ماند.</p>}{!result.items.length?<p role="status" className="my-8">درخواستی برای بررسی وجود ندارد.</p>:<ul className="my-7 space-y-4">{result.items.map(a=><li key={a.id} className="surface-card p-6"><Link className="font-bold underline" href={`/fa/admin/partner-submissions/${a.id}`}>{applicationInput.parse(a.currentRevision?.definition).businessName}</Link><p className="mt-3">{a.kind==='GOODS'?'کالا':'خدمت'} — {stateLabels[a.state]??a.state} — نسخهٔ {a.version}</p></li>)}</ul>}<PartnerPager base="/fa/admin/partners" page={result.page} total={result.total}/></PartnerShell>;
}
