'use server';
import {revalidatePath,refresh} from 'next/cache';
import {requireUser} from '../../../lib/auth/guards';
import {db} from '../../../lib/db';
import {runProtectedCommand} from '../../../modules/settlements/infrastructure/ui';
import {protectedErrors,type ProtectedFormState} from '../../../modules/settlements/domain/form-state';
import {LocalProtectedProvider} from '../../../modules/settlements/infrastructure/local-provider';
export async function protectedCommand(_previous:ProtectedFormState,data:FormData):Promise<ProtectedFormState>{
 const rawKey=data.get('requestKey'),requestKey=typeof rawKey==='string'&&/^[a-zA-Z0-9_-]{8,120}$/.test(rawKey)?rawKey:undefined;
 try{
  const user=await requireUser(),secret=process.env.PROTECTED_LAB_SIGNING_SECRET;
  const provider=process.env.PROTECTED_COMMERCE_LAB==='enabled'&&secret?new LocalProtectedProvider(db,secret):undefined;
  await runProtectedCommand(db,user.id,data,{eliUserId:process.env.ELI_APPROVER_USER_ID,provider});
  for(const path of ['/fa/account/partner','/fa/account/orders','/fa/admin/disputes','/fa/admin/settlements','/fa/admin/fulfillment'])revalidatePath(path,'layout');
  refresh();
  return {status:'success',message:'اقدام ثبت شد؛ وضعیت نمایش‌داده‌شده را بررسی کنید. ثبت یا تأیید، به معنی انتقال وجه واقعی نیست.',requestKey};
 }catch(error){const raw=error instanceof Error?error.message:'',code=Object.hasOwn(protectedErrors,raw)?raw:'INVALID_REQUEST';return {status:'error',code,message:protectedErrors[code]??'درخواست ثبت نشد. ورودی‌ها و وضعیت را بررسی کنید؛ اطلاعات قبلی حذف نشده‌اند.',requestKey};}
}
