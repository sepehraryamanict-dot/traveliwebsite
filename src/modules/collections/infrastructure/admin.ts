import {notFound,redirect} from 'next/navigation';
import {requireRole} from '../../../lib/auth/guards';
export async function collectionAdminActor(){
 try{const user=await requireRole('Admin');return {id:user.id,roles:user.roles.map(row=>row.role)};}
 catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')notFound();throw error;}
}
