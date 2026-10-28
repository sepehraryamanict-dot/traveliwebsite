import {redirect} from 'next/navigation';
import {requireRole} from '../../../lib/auth/guards';
export async function requireDestinationAdmin(){try{return await requireRole('Admin');}catch(e){if(e instanceof Error&&e.message==='AUTH_REQUIRED')redirect('/fa/login');if(e instanceof Error&&e.message==='FORBIDDEN')redirect('/fa/account?notice=admin-required');throw e;}}
