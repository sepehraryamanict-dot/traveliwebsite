'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireUser} from '../../../lib/auth/guards';
import {physicalCheckout,physicalOrderReader,physicalLocalProvider} from '../../../modules/commerce/infrastructure/checkout-runtime';
import {checkoutFields,checkoutError,type CheckoutFormState} from '../../../modules/commerce/application/checkout-form-state';
function failure(error:unknown,data:FormData,operation:'confirm'|'cancel'|'simulate'){
 if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return checkoutError(error,data,operation);
}
export async function confirmPhysicalOrder(cartVersion:number,digest:string,key:string,_previous:CheckoutFormState,data:FormData):Promise<CheckoutFormState>{
 let id:string;
 try{const user=await requireUser();const shipping=checkoutFields(data);const order=await physicalCheckout().confirm(user.id,{cartVersion,quoteDigest:digest,idempotencyKey:key,shipping});id=order.id;}
 catch(error){return {...failure(error,data,'confirm'),submittedDigest:digest};}
 revalidatePath('/fa/cart');revalidatePath('/fa/account/orders');redirect(`/fa/account/orders/${id}`);
}
export async function cancelPhysicalOrder(id:string,_previous:CheckoutFormState,data:FormData):Promise<CheckoutFormState>{
 try{const user=await requireUser();checkoutFields(data,false);await physicalOrderReader().cancel(user.id,id);}
 catch(error){return failure(error,data,'cancel');}
 revalidatePath(`/fa/account/orders/${id}`);revalidatePath('/fa/account/orders');revalidatePath('/fa/cart');return {status:'success'};
}
export async function simulatePhysicalPayment(id:string,outcome:'success'|'failed',_previous:CheckoutFormState,data:FormData):Promise<CheckoutFormState>{
 try{const user=await requireUser();checkoutFields(data,false);z.enum(['success','failed']).parse(outcome);const service=physicalCheckout();const order=await service.read(user.id,id);const provider=physicalLocalProvider();const event=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome});await service.settle(provider,event.body,event.signature);}
 catch(error){return failure(error,data,'simulate');}
 revalidatePath(`/fa/account/orders/${id}`);revalidatePath('/fa/account/orders');revalidatePath('/fa/cart');return {status:'success'};
}
