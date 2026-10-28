'use server';
import {revalidatePath} from 'next/cache';
import {requireUser} from '../../../../lib/auth/guards';
import {db} from '../../../../lib/db';
import {runRankingCommand,type RankingFormState} from '../../../../modules/partners/performance/ui';
export async function rankingCommand(_previous:RankingFormState,data:FormData):Promise<RankingFormState>{
 try{const user=await requireUser(),result=await runRankingCommand(user.id,data,db,process.env.ELI_APPROVER_USER_ID);for(const path of ['/fa/admin/partner-ranking','/fa/partners','/fa/travel-shop','/fa/souvenirs','/fa/jeweli','/fa/tours','/fa/stays'])revalidatePath(path);revalidatePath('/fa/partners/[slug]','page');return result;}
 catch(error){const code=error instanceof Error?error.message:'';return {status:'error',message:code==='ELI_APPROVAL_REQUIRED'?'تأیید نهایی فقط در اختیار حساب فعال الی است.':code==='CONFLICT'?'نسخه تغییر کرده است؛ صفحه را تازه کنید.':code==='AUTH_REQUIRED'?'برای این عملیات وارد حساب مجاز شوید.':code==='SOURCE_LIMIT_EXCEEDED'||code==='PARTNER_LIMIT_EXCEEDED'?'حجم داده از سقف ایمن عبور کرده است؛ هیچ نتیجه ناقصی منتشر نشد.':'عملیات ثبت نشد؛ مقادیر، دسترسی، وضعیت سیاست و زمان UTC را بررسی کنید.'};}
}
