'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireUser,requireRole} from '../../../../lib/auth/guards';
import {productRatings} from '../../../../modules/ratings/runtime';
import {reviewFields,reviewFailure,type ReviewFormState} from '../../../../modules/ratings/domain/form-state';
function refresh(ratingId?:string,orderId?:string){
 for(const path of ['/fa/account/reviews','/fa/admin/reviews',...(ratingId?[`/fa/account/reviews/${ratingId}`]:[]),...(orderId?[`/fa/account/orders/${orderId}`,`/fa/account/orders/${orderId}/reviews`]:[])])revalidatePath(path);
 revalidatePath('/fa/travel-shop','layout');revalidatePath('/fa/souvenirs','layout');
}
function failed(error:unknown,data:FormData,version:number){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return reviewFailure(error,data,version);}
export async function createPurchaseReview(orderId:string,productId:string,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireUser();const row=await productRatings.createForPurchase(actor.id,orderId,productId,{...reviewFields(data),expectedVersion:0});refresh(row.id,orderId);return {status:'success',ratingId:row.id};}catch(error){return failed(error,data,0);}
}
export async function editPurchaseReview(ratingId:string,version:number,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireUser();const row=await productRatings.edit(actor.id,ratingId,{...reviewFields(data),expectedVersion:version});refresh(row.id);return {status:'success',ratingId:row.id};}catch(error){return failed(error,data,version);}
}
export async function hidePurchaseReview(ratingId:string,version:number,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireRole('Admin');let reason:string|undefined;for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(key!=='reason'||reason!==undefined||typeof value!=='string'||value.length>500)throw new Error('VALIDATION');reason=value;}await productRatings.hide(actor.id,ratingId,{expectedVersion:version,reason});refresh(ratingId);return {status:'success',ratingId};}catch(error){return failed(error,data,version);}
}
