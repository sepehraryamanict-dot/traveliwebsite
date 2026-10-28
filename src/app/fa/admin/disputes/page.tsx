import Link from 'next/link';
import {redirect} from 'next/navigation';
import {partnerUser} from '../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../lib/db';
import {ProtectedShell,Unavailable,label,Pager} from '../../../../components/protected-commerce/shared';
import {safePage} from '../../../../components/partners/shared';
import {ProtectedForm} from '../../../../components/protected-commerce/form';
export const dynamic='force-dynamic';export const metadata={title:'رسیدگی مالی به اختلاف‌ها',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){
 const user=await partnerUser(),ui=new ProtectedCommerceUI(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});if(!await ui.ready())return <ProtectedShell title="رسیدگی مالی"><Unavailable/></ProtectedShell>;let result;try{result=await ui.financeCases(user.id,safePage((await searchParams).page));}catch(error){if(error instanceof Error&&error.message==='FINANCE_AUTHORITY_REQUIRED')redirect('/fa/account');throw error;}
 return <ProtectedShell title="رسیدگی مالی به اختلاف‌ها">
  {!result.items.length&&<p role="status">پرونده‌ای ثبت نشده است.</p>}{result.items.map(c=><article key={c.id} className="surface-card my-4 p-5"><Link href={`/fa/admin/disputes/${c.id}`} className="underline">پرونده {c.id}</Link><p>{label(c.state)}</p></article>)}
  {result.lateOrders.length>0&&<h2 className="my-6 text-xl font-bold">پرداخت‌های دیرهنگامِ نیازمند پیگیری</h2>}{result.lateOrders.map(o=><ProtectedForm key={o.id} intent="late.case" id={o.id} label={`ایجاد پرونده پرداخت دیرهنگام ${o.number}`} reason/>)}
  {result.unfulfilled.length>0&&<h2 className="my-6 text-xl font-bold">تعهدهای پرداخت‌شدهٔ ردشده یا منقضی</h2>}{result.unfulfilled.map(a=><ProtectedForm key={a.id} intent="unfulfilled.case" id={a.id} label={`ایجاد پرونده عدم ارسال ${a.number} — ${a.id}`} reason/>)}
  <Pager page={result.page} count={Math.max(result.items.length,result.lateOrders.length,result.unfulfilled.length)} base="/fa/admin/disputes"/></ProtectedShell>;
}
