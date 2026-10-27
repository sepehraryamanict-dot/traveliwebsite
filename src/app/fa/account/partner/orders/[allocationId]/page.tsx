import {notFound} from 'next/navigation';
import {partnerUser} from '../../../../../../modules/partners/application/page-access';
import {ProtectedShipments} from '../../../../../../modules/commerce/infrastructure/shipments';
import {ProtectedCommerceUI} from '../../../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../../../lib/db';
import {ProtectedShell,Unavailable,label} from '../../../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../../../components/protected-commerce/form';
export const dynamic='force-dynamic';export const metadata={title:'اجرای سفارش همکاری',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{allocationId:string}>}){
 const user=await partnerUser();if(!await new ProtectedCommerceUI(db).ready())return <ProtectedShell title="اجرای سفارش همکاری"><Unavailable/></ProtectedShell>;
 const id=(await params).allocationId;let a;try{a=await new ProtectedShipments(db).readSeller(user.id,id);}catch(error){if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;}
 return <ProtectedShell title="اجرای سفارش همکاری">
  <p>{label(a.state)}</p><p>مهلت پذیرش: {a.acceptBy??'—'}؛ مهلت ارسال: {a.shipBy??'—'}</p>
  {a.shipping&&<address className="surface-card my-5 whitespace-pre-wrap break-words p-5 not-italic"><h2 className="mb-3 font-bold">نشانی خصوصی این سفارش؛ فقط برای ارسال</h2>{a.shipping.recipient} — {a.shipping.phone}<br/>{a.shipping.city}، {a.shipping.address}<br/>کد پستی: {a.shipping.postalCode}</address>}
  <ul className="my-5">{a.lines.map(l=><li key={l.id} className="break-all py-2">قلم {l.productId} — تعداد {l.quantity}؛ تخصیص به مرسوله: {l.planned}</li>)}</ul>
  {a.state==='AWAITING_ACCEPTANCE'&&<><ProtectedForm intent="accept" id={id} version={a.version} label="پذیرش سفارش"/><ProtectedForm intent="reject" id={id} version={a.version} label="رد سفارش با حفظ تعهد بازپرداخت"/></>}
  {a.state==='ACCEPTED'&&a.lines.some(l=>l.quantity>l.planned)&&<ProtectedForm key={a.version} intent="tracking" id={id} version={a.version} label="ثبت مرسوله؛ در انتظار تأیید ارسال" fields={[{name:'carrier',label:'نام حمل‌کننده'},{name:'tracking',label:'کد رهگیری'}]} lineItems={a.lines.filter(l=>l.quantity>l.planned).map(l=>({id:l.id,title:l.productId,remaining:l.quantity-l.planned}))}/>}
  <h2 className="mt-8 text-xl font-bold">مرسوله‌ها</h2>{a.shipments.map(s=><article key={s.id} className="surface-card my-4 p-5"><p>{label(s.state)}</p><p className="break-all">{s.carrier} — {s.tracking}</p></article>)}
 </ProtectedShell>;
}
