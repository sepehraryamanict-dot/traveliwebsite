import {redirect} from 'next/navigation';
import {requireUser} from '../../../lib/auth/guards';
import {commerceService} from '../../../modules/commerce/infrastructure';
import {CartView} from '../../../components/commerce/cart-view';
import {pageMetadata} from '../../../modules/seo/metadata';
import {correlationId,logEvent} from '../../../lib/observability/logging';
export const dynamic='force-dynamic';export const metadata=pageMetadata('/fa/cart','سبد خرید');
export default async function Cart(){
 let cart;try{const user=await requireUser();cart=await commerceService.read({id:user.id,roles:user.roles.map(row=>row.role)});}
 catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');logEvent('error','commerce.cart_read_failed',{requestId:correlationId(null)});return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">سبد خرید</h1><p role="alert" className="mt-6">سبد موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.</p></main>;}
 return <CartView cart={cart}/>;
}
