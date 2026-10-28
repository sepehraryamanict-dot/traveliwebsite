import {redirect} from 'next/navigation';
import {partnerUser} from '../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../lib/db';
import {ProtectedShell,Unavailable,label,Pager} from '../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../components/protected-commerce/form';
import {safePage} from '../../../../components/partners/shared';
export const dynamic='force-dynamic';export const metadata={title:'صف تسویه الی',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){const user=await partnerUser(),ui=new ProtectedCommerceUI(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});if(!await ui.ready())return <ProtectedShell title="صف تسویه الی"><Unavailable/></ProtectedShell>;let result;try{result=await ui.payoutQueue(user.id,safePage((await searchParams).page));}catch(error){if(error instanceof Error&&error.message==='ELI_APPROVAL_REQUIRED')redirect('/fa/account');throw error;}
 return <ProtectedShell title="صف تسویه الی">
  <h2 className="text-xl font-bold">پیشنهادها و انتقال‌ها</h2>{!result.items.length&&<p role="status">پیشنهاد تسویه‌ای وجود ندارد.</p>}
  {result.items.map(p=><article key={`${p.id}-${p.version}`} className="surface-card my-5 break-words p-5"><p>{p.id} — {p.amountMinor} {p.currency} — {label(p.state)}</p>{p.state==='CANDIDATE'&&<ProtectedForm intent="payout.approve" id={p.id} version={p.version} label="تأیید مستقل الی و رزرو مبلغ" reason/>}{['ELI_APPROVED','PROCESSING','RECONCILIATION_REQUIRED'].includes(p.state)&&<ProtectedForm intent="payout.run" id={p.id} label="اجرای شبیه‌ساز یا تطبیق نتیجه"/>}</article>)}
  <h2 className="my-7 text-xl font-bold">آزادسازی سهم واجد شرایط</h2>
  {result.allocations.map(a=><article key={`${a.id}-${a.version}`} className="surface-card my-4 break-words p-5"><p>{a.id} — {label(a.state)}</p><ProtectedForm intent="available.release" id={a.id} version={a.version} label="بررسی و آزادسازی مطالبه" fields={[{name:'amountMinor',label:`مبلغ صحیح در واحد پایه ${a.currency}`}]} /><ProtectedForm intent="reserve.release" id={a.id} version={a.version} label="آزادسازی ذخیره پس از سررسید سیاست" reason fields={[{name:'amountMinor',label:`مبلغ ذخیره در واحد پایه ${a.currency}`}]} /><ProtectedForm intent="risk.reconcile" id={a.id} label="تطبیق ظرفیت ریسک با تعهد باقی‌مانده" reason/><ProtectedForm intent="risk.consume" id={a.id} label="ثبت شاهد مصرف پوشش؛ بدون افزایش ظرفیت" fields={[{name:'proof',label:'شاهد نرمال‌شدهٔ شبیه‌ساز',type:'textarea'},{name:'signature',label:'امضای شاهد'}]}/></article>)}
  <h2 className="my-7 text-xl font-bold">مقصد آزمایشی نسخه‌دار</h2>
  {[...new Map(result.allocations.map(a=>[a.partnerId,a])).values()].map(a=><ProtectedForm key={a.partnerId+':'+(result.controls.find(c=>c.partnerId===a.partnerId)?.version??0)} intent="destination" id={a.partnerId} version={result.controls.find(c=>c.partnerId===a.partnerId)?.version??0} label={`ثبت مقصد آزمایشی همکار ${a.partnerId}`} fields={[{name:'currency',label:'کد ارز',value:a.currency},{name:'providerRef',label:'مرجع مصنوعی مقصد، با پیشوند TEST_ONLY-'},{name:'maskedLabel',label:'عنوان پوشیدهٔ مقصد (بدون اطلاعات بانکی واقعی)'}]}/>)}
  <h2 className="my-7 text-xl font-bold">اعطا و لغو صریح اختیار مالی</h2><p>این مجوز با تأیید تسویه به فروشنده فرق دارد. حتی ادمین مالی نیز نمی‌تواند به جای الی تسویه را تأیید کند.</p>
  {result.users.map(u=><ProtectedForm key={u.id+':'+u.version} intent="finance.grant" id={u.id} version={u.version} label={`اختیار مالی ${u.name} — ${u.enabled?'فعال':'غیرفعال'}`} reason fields={[{name:'enabled',label:'وضعیت مجوز',value:u.enabled?'true':'false',options:[{value:'false',label:'لغو یا غیرفعال'},{value:'true',label:'اعطای صریح اختیار مالی'}]}]}/>)}
  <Pager page={result.page} count={Math.max(result.items.length,result.users.length)} base="/fa/admin/settlements"/><p className="my-5">مقصد، سیاست و مجوز مالی باید صریح و نسخه‌دار تعریف شوند؛ هیچ حساب یا سیاستی با باز کردن این صفحه ساخته نمی‌شود.</p>
 </ProtectedShell>;
}
