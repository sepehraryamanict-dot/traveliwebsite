import {notFound} from 'next/navigation';
import {partnerUser} from '../../../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../../../modules/settlements/infrastructure/ui';
import {ProtectedCases} from '../../../../../../modules/commerce/infrastructure/returns';
import {db} from '../../../../../../lib/db';
import {ProtectedShell,Unavailable,label} from '../../../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../../../components/protected-commerce/form';
export const dynamic='force-dynamic';export const metadata={title:'پیگیری و حمایت خرید',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const user=await partnerUser(),ui=new ProtectedCommerceUI(db);if(!await ui.ready())return <ProtectedShell title="پیگیری و حمایت خرید"><Unavailable/></ProtectedShell>;
 const id=(await params).id;let data;try{data=await ui.buyerOrder(user.id,id);}catch(error){if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;}
 const cases=new ProtectedCases(db),details=await Promise.all(data.cases.map(c=>cases.read(user.id,c.id)));
 const fields=[{name:'lineId',label:'قلم درخواست',options:data.lines.map(l=>({value:l.id,label:`${l.productId} — تعداد خرید: ${l.quantity}`}))},{name:'quantity',label:'تعداد مورد درخواست',type:'number' as const,value:'1'}];
 return <ProtectedShell title={`حمایت خرید ${data.order.number}`}>
  {data.shipments.map(s=><article key={`${s.id}-${s.version}`} className="surface-card my-4 break-words p-5" data-shipment-id={s.id}><p>{s.carrier} — {s.tracking}: {label(s.state)}</p>{['CARRIER_ACCEPTED','IN_TRANSIT'].includes(s.state)&&<ProtectedForm intent="receipt" id={s.id} version={s.version} label="تأیید دریافت این مرسوله"/>}</article>)}
  {!data.lines.length?<p>این رسید از گردش قدیمی است؛ برای پیگیری با پشتیبانی خرید ارتباط بگیرید.</p>:<><ProtectedForm intent="dispute" id={id} label="ثبت اختلاف دربارهٔ کالا" fields={fields} reason/><ProtectedForm intent="return" id={id} label="درخواست مرجوعی کالای تحویل‌شده" fields={fields} reason/></>}
  <h2 className="my-6 text-xl font-bold">پرونده‌های من</h2>{!details.length&&<p role="status">هنوز پرونده‌ای ثبت نشده است.</p>}
  {details.map(c=><article key={`${c.id}-${c.version}`} className="surface-card my-5 p-5"><h3>{c.kind==='RETURN'?'مرجوعی':'اختلاف'} — {label(c.state)}</h3><p className="my-3 whitespace-pre-wrap break-words">{c.reason}</p><ul>{c.events.map((e,i)=><li key={i} className="my-2 whitespace-pre-wrap break-words">{e.createdAt} — {e.action}: {e.evidence}</li>)}</ul>{c.state==='OPEN'&&<ProtectedForm intent="withdraw" id={c.id} version={c.version} label="انصراف از درخواست باز" reason/>}{c.state==='RETURN_EXPECTED'&&<ProtectedForm intent="returnTracking" id={c.id} version={c.version} label="ثبت رهگیری برگشت" fields={[{name:'carrier',label:'حمل‌کننده'},{name:'tracking',label:'کد رهگیری برگشت'}]}/>}</article>)}
 </ProtectedShell>;
}
