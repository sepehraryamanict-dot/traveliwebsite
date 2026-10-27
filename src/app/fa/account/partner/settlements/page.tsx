import {partnerUser} from '../../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../../lib/db';
import {ProtectedShell,Unavailable,label,Pager} from '../../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../../components/protected-commerce/form';
import {safePage} from '../../../../../components/partners/shared';
export const dynamic='force-dynamic';export const metadata={title:'مطالبات همکاری',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){
 const user=await partnerUser(),ui=new ProtectedCommerceUI(db);if(!await ui.ready())return <ProtectedShell title="مطالبات همکاری"><Unavailable/></ProtectedShell>;
 const result=await ui.sellerSettlements(user.id,safePage((await searchParams).page));
 return <ProtectedShell title="مطالبات همکاری">{!result.items.length&&<p role="status">هنوز مطالبه‌ای وجود ندارد.</p>}{result.items.map(a=><article key={a.id} className="surface-card my-5 break-words p-5">
  <h2 className="font-bold">سهم سفارش {a.id} — {a.currency}</h2><dl className="my-4 grid grid-cols-2 gap-3">{Object.entries({نگهداری:a.balance.heldMinor,ذخیره:a.balance.reserveMinor,اختلاف:a.balance.disputedMinor,'قابل تسویه':a.balance.availableMinor,'انتقال در جریان':a.balance.inflightMinor,'تسویه تأییدشده':a.balance.paidMinor,'مطالبه جبران':a.balance.recoveryReceivableMinor}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  {BigInt(a.balance.availableMinor)>0n&&<ProtectedForm intent="payout.candidate" id={a.id} label="درخواست بررسی تسویه توسط الی" fields={[{name:'amountMinor',label:'مبلغ صحیح در واحد پایه ارز',value:a.balance.availableMinor}]}/>}
  <ul>{a.payouts.map(p=><li key={p.id}>{p.amountMinor} {p.currency} — {label(p.state)}</li>)}</ul>
  {a.cases.length>0&&<h3 className="my-4 font-bold">پرونده‌های مربوط به سهم شما</h3>}{a.cases.map(c=><section key={`${c.id}-${c.version}`} className="my-5"><p>{c.kind==='RETURN'?'مرجوعی':'اختلاف'} — {label(c.state)}</p><p className="my-3 text-sm">پاسخ شما برای خریدار و ادمین مالی ثبت می‌شود؛ ثبت پاسخ یا اعتراض، تصمیم مالی را خودکار تغییر نمی‌دهد.</p><ProtectedForm intent="seller.response" id={c.id} version={c.version} label="ثبت پاسخ یا اعتراض همکار" reason fields={[{name:'allocationId',label:'شناسهٔ سهم همین سفارش',value:a.id}]}/></section>)}
 </article>)}<Pager page={result.page} count={result.items.length} base="/fa/account/partner/settlements"/></ProtectedShell>;
}
