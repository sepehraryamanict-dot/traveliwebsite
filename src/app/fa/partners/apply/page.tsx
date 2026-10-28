import Link from 'next/link';
import {requireUser} from '../../../../lib/auth/guards';
import {ApplicationForm} from '../../../../components/partners/forms';
import {PartnerShell,PartnerUnavailable} from '../../../../components/partners/shared';
import {partnerUI} from '../../../../modules/partners/application/page-access';
import {preselectedChannel} from '../../../../modules/partners/application/form-state';
export const dynamic='force-dynamic';
export const metadata={title:'درخواست همکاری با تراولی',robots:{index:false,follow:false}};
export default async function Apply({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const channel=preselectedChannel((await searchParams).channel);let user;try{user=await requireUser();}catch(error){if(!(error instanceof Error)||error.message!=='AUTH_REQUIRED')throw error;}
 return <PartnerShell title="درخواست همکاری با تراولی"><p className="max-w-3xl leading-9">برای عرضهٔ زیورآلات، تجهیزات سفر، سوغات، تور یا معرفی اقامتگاه، کسب‌وکار خود را معرفی کنید. درخواست خصوصی ابتدا بررسی و برای تصمیم نهایی به الی ارجاع می‌شود؛ فروشنده مستقیماً محصول منتشر نمی‌کند.</p><ol className="my-7 grid gap-4 sm:grid-cols-3">{['۱. معرفی و ذخیرهٔ خصوصی','۲. بررسی و تکمیل اطلاعات','۳. تصمیم الی و انتشار مستقل'].map(x=><li key={x} className="surface-card p-5 font-bold">{x}</li>)}</ol><p className="leading-8">درخواست بررسی الی اختیاری است. نمونه را بدون هماهنگی ارسال نکنید. رتبه و فروش یا تأیید محصول از ثبت درخواست استنتاج نمی‌شود.</p>{!user?<div className="surface-card my-8 p-7"><p className="mb-5">برای حفظ محرمانگی درخواست وارد حساب شوید.</p><Link className="button-primary" href="/fa/login">ورود به حساب</Link><Link className="mx-5 underline" href="/fa/register">ساخت حساب</Link></div>:await partnerUI().ready()?<ApplicationForm channel={channel}/>:<PartnerUnavailable/>}<Link className="underline" href="/fa/account/partner">پیگیری درخواست‌های من</Link></PartnerShell>;
}
