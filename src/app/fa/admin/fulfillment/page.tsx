import {redirect} from 'next/navigation';
import {partnerUser} from '../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../lib/db';
import {ProtectedShell,Unavailable,label,Pager} from '../../../../components/protected-commerce/shared';
import {ProtectedForm} from '../../../../components/protected-commerce/form';
import {safePage} from '../../../../components/partners/shared';
export const dynamic='force-dynamic';export const metadata={title:'بررسی شواهد ارسال',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){const user=await partnerUser(),ui=new ProtectedCommerceUI(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});if(!await ui.ready())return <ProtectedShell title="بررسی شواهد ارسال"><Unavailable/></ProtectedShell>;let result;try{result=await ui.operatorShipments(user.id,safePage((await searchParams).page));}catch(error){if(error instanceof Error&&error.message==='FORBIDDEN')redirect('/fa/account');throw error;}
 return <ProtectedShell title="بررسی شواهد ارسال"><p>بررسی عملیاتی شاهد، اتصال خودکار به شرکت حمل نیست؛ منبع و دلیل بررسی را بنویسید.</p>{!result.items.length&&<p role="status">مرسوله‌ای برای بررسی وجود ندارد.</p>}{result.items.map(s=><article key={`${s.id}-${s.version}`} data-shipment-id={s.id} className="surface-card my-5 break-words p-5"><h2 className="font-bold">{s.carrier} — {s.tracking}</h2><p>{label(s.state)}</p>{s.state!=='DELIVERED'&&<ProtectedForm intent="carrier" id={s.id} version={s.version} label="ثبت بررسی مستند حمل" reason fields={[{name:'kind',label:'نوع شاهد',options:s.state==='TRACKING_SUBMITTED'?[{value:'CARRIER_ACCEPTED',label:'پذیرش واقعی توسط حمل‌کننده'}]:[{value:'IN_TRANSIT',label:'حمل در مسیر'},{value:'DELIVERED',label:'تحویل مستند به گیرنده'}]}]}/>}</article>)}<Pager page={result.page} count={result.items.length} base="/fa/admin/fulfillment"/></ProtectedShell>;
}
