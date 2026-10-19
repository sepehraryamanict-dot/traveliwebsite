import {requireRole} from '../../../lib/auth/guards';
import {redirect} from 'next/navigation';
export async function tourAdmin(){try{return await requireRole('Admin');}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');if(error instanceof Error&&error.message==='FORBIDDEN')return null;throw error;}}
