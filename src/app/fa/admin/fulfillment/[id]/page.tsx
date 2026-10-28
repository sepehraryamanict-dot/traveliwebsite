import {notFound,redirect} from 'next/navigation';
import {partnerUser} from '../../../../../modules/partners/application/page-access';
import {ProtectedShipments} from '../../../../../modules/commerce/infrastructure/shipments';
import {db} from '../../../../../lib/db';
import {ProtectedShell,Unavailable,label} from '../../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../../components/protected-commerce/form';
import {ProtectedCommerceUI} from '../../../../../modules/settlements/infrastructure/ui';
export const dynamic='force-dynamic';export const metadata={title:'تحویل عملیاتی تعهد موجود',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const user=await partnerUser(),options={eliUserId:process.env.ELI_APPROVER_USER_ID};if(!await new ProtectedCommerceUI(db,options).ready())return <ProtectedShell title="تحویل عملیاتی"><Unavailable/></ProtectedShell>;
 let a;try{a=await new ProtectedShipments(db,options).readOperator(user.id,(await params).id);}catch(error){if(error instanceof Error&&error.message==='FORBIDDEN')redirect('/fa/account');if(error instanceof Error&&error.message==='NOT_FOUND')notFound();throw error;}
 return <ProtectedShell title="تحویل عملیاتی تعهد موجود"><p>این اقدام انتساب تاریخی فروشنده را تغییر نمی‌دهد؛ دلیل و شاهد ثبت می‌شود و مجوز عرضه جدید همکار تعلیق‌شده نیست.</p><p>{label(a.state)}</p>{a.shipping&&<section className="surface-card my-5 p-5"><h2>نشانی خصوصی فقط برای اجرای این تعهد</h2><p>{a.shipping.recipient} — {a.shipping.phone}</p><p>{a.shipping.city} — {a.shipping.address} — {a.shipping.postalCode}</p></section>}<section key={a.version}>{a.state==='AWAITING_ACCEPTANCE'&&<ProtectedForm intent="operator.accept" id={a.id} version={a.version} label="پذیرش عملیاتی با ثبت دلیل" reason/>}{a.state==='ACCEPTED'&&a.lines.some(l=>l.quantity>l.planned)&&<ProtectedForm intent="operator.tracking" id={a.id} version={a.version} label="ثبت مرسوله توسط اپراتور" reason fields={[{name:'carrier',label:'نام حمل‌کننده'},{name:'tracking',label:'کد رهگیری'}]} lineItems={a.lines.filter(l=>l.quantity>l.planned).map(l=>({id:l.id,title:l.productId,remaining:l.quantity-l.planned}))}/>}</section></ProtectedShell>;
}
