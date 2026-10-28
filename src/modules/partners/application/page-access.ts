import 'server-only';
import {redirect} from 'next/navigation';
import {requireUser} from '../../../lib/auth/guards';
import {db} from '../../../lib/db';
import {PartnerUI} from '../infrastructure/ui';
export const partnerUI=()=>new PartnerUI(db,{eliUserId:process.env.ELI_APPROVER_USER_ID});
export async function partnerUser(){try{return await requireUser();}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');throw error;}}
export async function partnerStaff(){const user=await partnerUser();try{return {user,...await partnerUI().authorize({userId:user.id})};}catch{redirect('/fa/account');}}
