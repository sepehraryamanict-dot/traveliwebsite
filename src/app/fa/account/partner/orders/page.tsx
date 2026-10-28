import Link from 'next/link';
import {partnerUser} from '../../../../../modules/partners/application/page-access';
import {ProtectedCommerceUI} from '../../../../../modules/settlements/infrastructure/ui';
import {db} from '../../../../../lib/db';
import {ProtectedShell,Unavailable,Pager,label} from '../../../../../components/protected-commerce/shared';
import {safePage} from '../../../../../components/partners/shared';
export const dynamic='force-dynamic';export const metadata={title:'سفارش‌های همکاری',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){const user=await partnerUser(),ui=new ProtectedCommerceUI(db);if(!await ui.ready())return <ProtectedShell title="سفارش‌های همکاری"><Unavailable/></ProtectedShell>;const rows=await ui.sellerOrders(user.id,safePage((await searchParams).page));return <ProtectedShell title="سفارش‌های همکاری">{!rows.items.length&&<p role="status">هنوز سفارش حفاظت‌شده‌ای برای شما ثبت نشده است.</p>}<ul>{rows.items.map(r=><li key={r.id} className="surface-card my-3 break-words p-5"><Link className="underline" href={`/fa/account/partner/orders/${r.id}`}>سفارش همکاری {r.id}</Link><p>{label(r.state)} — {r.amountMinor} {r.currency}</p></li>)}</ul><Pager page={rows.page} count={rows.items.length} base="/fa/account/partner/orders"/></ProtectedShell>;}
