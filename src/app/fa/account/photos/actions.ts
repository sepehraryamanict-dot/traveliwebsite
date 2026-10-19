'use server';
import {redirect} from 'next/navigation';import {revalidatePath} from 'next/cache';import {z} from 'zod';
import {requireUser,requireRole} from '../../../../lib/auth/guards';
import {photoCheckout,photoOrderReader,photoPayment,photoRefund} from '../../../../modules/commerce/infrastructure/photo-runtime';
import {photoFields,photoFailure,type PhotoFormState} from '../../../../modules/commerce/application/photo-form-state';
function failed(error:unknown,data:FormData){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return photoFailure(error,data);}
function refresh(id:string){for(const path of ['/fa/account/photos','/fa/account/licenses',`/fa/account/photos/${id}`,'/fa/admin/photo-orders',`/fa/admin/photo-orders/${id}`])revalidatePath(path);}
export async function confirmPhoto(offerId:string,digest:string,key:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{
 let id:string;try{const actor=await requireUser();photoFields(data,[]);id=(await photoCheckout().confirm(actor.id,offerId,{quoteDigest:digest,idempotencyKey:key})).id;}catch(error){return {...failed(error,data),submittedDigest:digest};}refresh(id);redirect(`/fa/account/photos/${id}`);
}
export async function simulatePhoto(id:string,outcome:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{
 try{const actor=await requireUser();photoFields(data,[]);const parsed=z.enum(['success','failed']).parse(outcome);const service=photoCheckout();const order=await service.read(actor.id,id);const provider=photoPayment();const event=provider.simulate({orderId:order.id,amountMinor:order.amountMinor,currency:order.currency,outcome:parsed});await service.settle(provider,event.body,event.signature);refresh(id);return {status:'success'};}catch(error){return failed(error,data);}
}
export async function cancelPhoto(id:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireUser();photoFields(data,[]);await photoOrderReader.cancel(actor.id,id);refresh(id);return {status:'success'};}catch(error){return failed(error,data);}}
export async function requestPhotoRefund(id:string,version:number|null,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireUser();await photoOrderReader.requestRefund(actor.id,id,{...photoFields(data,['reason']),...(version===null?{}:{expectedVersion:version})});refresh(id);return {status:'success'};}catch(error){return {...failed(error,data),submittedVersion:version};}}
export async function reviewPhotoRefund(id:string,version:number,decision:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireRole('Admin');await photoOrderReader.reviewRefund(actor.id,id,{...photoFields(data,['reason']),expectedVersion:version,decision});refresh(id);return {status:'success'};}catch(error){return {...failed(error,data),submittedVersion:version};}}
export async function executePhotoRefund(id:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireRole('Admin');photoFields(data,[]);await photoOrderReader.executeRefund(actor.id,id,photoRefund());refresh(id);return {status:'success'};}catch(error){return failed(error,data);}}
