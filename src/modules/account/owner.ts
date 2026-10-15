import {redirect} from 'next/navigation';import {requireUser} from '../../lib/auth/guards';
export async function accountOwner(){return requireUser().catch(error=>{if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');throw error;});}
export function accountReadError(error:unknown):never{if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');throw error;}
