import {notFound,redirect} from 'next/navigation';
import {partnerUser} from '../../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../../lib/db';
import {ProtectedShell,Unavailable,label} from '../../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../../components/protected-commerce/form';
export const dynamic='force-dynamic';export const metadata={title:'رسیدگی خصوصی به پرونده',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){const user=await partnerUser(),ui=new ProtectedCommerceUI(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});if(!await ui.ready())return <ProtectedShell title="پرونده مالی"><Unavailable/></ProtectedShell>;let c;try{c=await ui.financeDetail(user.id,(await params).id);}catch(error){if(error instanceof Error&&error.message==='FINANCE_AUTHORITY_REQUIRED')redirect('/fa/account');if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;}
 return <ProtectedShell title="رسیدگی خصوصی به پرونده">
  <p>{label(c.state)}</p><p className="my-5 whitespace-pre-wrap break-words">{c.reason}</p><ul>{c.lines.map(l=><li key={l.lineId}>قلم {l.lineId}: تعداد {l.quantity} — مبلغ درخواست {l.amountMinor}</li>)}</ul>
  {c.events.map((e,i)=><p key={i} className="my-4 whitespace-pre-wrap break-words">{e.createdAt} — {e.action}: {e.evidence}</p>)}
  <section key={c.version}>
   {c.state==='OPEN'&&<><ProtectedForm intent="case.approve" id={c.id} version={c.version} label="پذیرش مستند درخواست" reason/><ProtectedForm intent="case.reject" id={c.id} version={c.version} label="رد با دلیل قابل پیگیری" reason/></>}
   {['RETURN_EXPECTED','RETURN_IN_TRANSIT'].includes(c.state)&&<ProtectedForm intent="return.receipt" id={c.id} version={c.version} label="ثبت دریافت فیزیکی و قرنطینه" reason/>}
   {c.state==='RETURN_RECEIVED'&&<><ProtectedForm intent="return.inspect.accept" id={c.id} version={c.version} label="تأیید بازرسی کالای برگشتی" reason/><ProtectedForm intent="return.inspect.reject" id={c.id} version={c.version} label="رد پس از بازرسی با دلیل" reason/></>}
   {c.stock.some(s=>s.state==='QUARANTINED')&&<><ProtectedForm intent="stock.restock" id={c.id} version={c.version} label="مجوز فروش مجدد پس از بررسی کالا" reason/><ProtectedForm intent="stock.dispose" id={c.id} version={c.version} label="خروج قطعی از موجودی قابل فروش" reason/></>}
   {['APPROVED','RETURN_ACCEPTED','NEEDS_FUNDING'].includes(c.state)&&<ProtectedForm intent="refund.authorize" id={c.id} version={c.version} label="بررسی وجه و مجوز بازپرداخت" reason/>}
  </section>
  {c.state==='NEEDS_FUNDING'&&<p role="status">پوشش نقدی کافی نیست؛ حق درخواست محفوظ است. فقط رسید تأمین وجه تأییدشده می‌تواند کسری را جبران کند؛ تغییر دستی موجودی مجاز نیست.</p>}
  {c.state==='NEEDS_FUNDING'&&<ProtectedForm intent="recovery.receipt" id={c.id} label="ثبت رسید امضاشدهٔ تأمین وجه جبران" fields={[{name:'proof',label:'رسید نرمال‌شده ارائه‌دهنده (JSON)',type:'textarea'},{name:'signature',label:'امضای معتبر ارائه‌دهنده'}]}/>}
  {c.intents.map(i=><article key={`${i.id}-${i.jobId}-${i.state}`} className="surface-card my-4 p-5"><p>{i.amountMinor} {i.currency} — {label(i.state)}</p>{i.state==='AUTHORIZED'&&!i.jobId&&<ProtectedForm intent="refund.enqueue" id={i.id} label="قرار دادن بازپرداخت در صف"/>}{i.state==='FAILED'&&i.jobId?<ProtectedForm intent="refund.retry" id={i.id} label="تأیید تلاش جایگزین پس از شکست قطعی" reason fields={[{name:'previousJobId',label:'شناسهٔ انتقال قطعاً ناموفق',value:i.jobId}]}/>:i.jobId&&i.state!=='SUCCEEDED'&&<ProtectedForm intent="refund.run" id={i.jobId} label="اجرا یا تطبیق شبیه‌ساز بازپرداخت"/>}</article>)}
 </ProtectedShell>;
}
