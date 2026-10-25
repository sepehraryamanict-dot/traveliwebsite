import Link from 'next/link';
import {notFound} from 'next/navigation';
import {PartnerShell,PartnerUnavailable,PartnerPager,stateLabels,safePage} from '../../../../components/partners/shared';
import {ApplicationForm,ActionForm} from '../../../../components/partners/forms';
import {partnerUI,partnerUser} from '../../../../modules/partners/application/page-access';
import {PartnerRepository} from '../../../../modules/partners/infrastructure/repository';
import {db} from '../../../../lib/db';
import {applicationInput} from '../../../../modules/partners/domain/validation';
import {PartnerDetail} from '../../../../components/partners/detail';
export const dynamic='force-dynamic';export const metadata={title:'همکاری من',robots:{index:false,follow:false}};
export default async function PartnerAccount({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await partnerUser(),actor={userId:user.id},ui=partnerUI(),q=await searchParams;
 if(!await ui.ready())return <PartnerShell title="همکاری من"><PartnerUnavailable/></PartnerShell>;
 if(typeof q.id==='string'){
  // Owner-only check precedes even the staff-capable detail read.
  const repo=new PartnerRepository(db);try{await repo.readOwnApplication(actor,q.id);}catch(error){if(error instanceof Error&&['NOT_FOUND','UNAVAILABLE'].includes(error.message))notFound();throw error;}
  const detail=await ui.detail(actor,q.id),a=detail.application,input=applicationInput.parse(a.currentRevision!.definition),editable=['DRAFT','NEEDS_CHANGES'].includes(a.state);
  return <PartnerShell title="پیگیری درخواست همکاری"><Link href="/fa/account/partner" className="underline">همهٔ درخواست‌های من</Link><PartnerDetail detail={detail}/>{editable&&<ApplicationForm initial={input} id={a.id} version={a.version}/>}<p className="my-4">پیش‌نویس را پس از ذخیره به‌صورت جدا برای بررسی ارسال کنید.</p>{a.state==='DRAFT'&&<ActionForm intent="submit" id={a.id} version={a.version} label="ارسال برای بررسی"/>}{['DRAFT','SUBMITTED','IN_REVIEW','NEEDS_CHANGES','READY_FOR_ELI'].includes(a.state)&&<ActionForm intent="withdraw" id={a.id} version={a.version} label="انصراف از درخواست"/>}{input.requestAssessment&&['SUBMITTED','IN_REVIEW','READY_FOR_ELI','APPROVED'].includes(a.state)&&<ActionForm intent="assessment" id={a.id} version={a.version} label="ثبت درخواست بررسی توسط الی"/>}</PartnerShell>;
 }
 const result=await new PartnerRepository(db).listOwnApplications(actor,{page:safePage(q.page)});
 return <PartnerShell title="همکاری من"><Link href="/fa/partners/apply" className="button-primary">درخواست همکاری تازه</Link>{!result.items.length?<p role="status" className="my-8">هنوز درخواستی ثبت نکرده‌اید.</p>:<ul className="my-8 space-y-4">{result.items.map(a=><li key={a.id} className="surface-card break-words p-6"><Link href={`/fa/account/partner?id=${a.id}`} className="font-bold underline">{a.kind==='GOODS'?'درخواست عرضهٔ کالا':'درخواست تور یا اقامتگاه'} — {stateLabels[a.state]??a.state}</Link><p className="mt-3 break-all text-sm">شمارهٔ پیگیری: {a.id}</p></li>)}</ul>}<PartnerPager page={result.page} total={result.total} base="/fa/account/partner"/></PartnerShell>;
}
