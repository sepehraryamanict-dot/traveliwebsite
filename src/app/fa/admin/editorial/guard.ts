import 'server-only';
import {redirect} from 'next/navigation';
import {requireUser} from '../../../../lib/auth/guards';
import {editorialRepository} from '../../../../modules/ratings/editorial-runtime';
export async function requireEditorial(){
 let user;try{user=await requireUser();}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');throw error;}
 try{await editorialRepository.authorize(user.id);}catch{redirect('/fa/account');}return user;
}
