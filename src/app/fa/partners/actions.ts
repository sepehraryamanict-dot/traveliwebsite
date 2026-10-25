'use server';
import {revalidatePath} from 'next/cache';
import {requireUser} from '../../../lib/auth/guards';
import {runPartnerCommand} from '../../../modules/partners/infrastructure/ui';
import {partnerFailure,type PartnerFormState} from '../../../modules/partners/application/form-state';
export async function partnerCommand(_previous:PartnerFormState,data:FormData):Promise<PartnerFormState>{
 try{const user=await requireUser();const result=await runPartnerCommand({userId:user.id},data,{eliUserId:process.env.ELI_APPROVER_USER_ID});for(const path of ['/fa/account/partner','/fa/admin/partners'])revalidatePath(path);revalidatePath('/fa/admin/partner-submissions/[id]','page');revalidatePath('/fa/partners/[slug]','page');return result;}
 catch(error){return partnerFailure(error,data);}
}
