'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireUser,requireRole} from '../../../../lib/auth/guards';
import {serviceReviews} from '../../../../modules/ratings/runtime';
import type {ServiceTarget} from '../../../../modules/ratings/domain/service-types';
import {reviewFields,reviewFailure,type ReviewFormState} from '../../../../modules/ratings/domain/form-state';
function refresh(id?:string){
 for(const path of ['/fa/account/service-reviews','/fa/admin/service-reviews',...(id?[`/fa/account/service-reviews/${id}`]:[])])revalidatePath(path);
 for(const path of ['/fa/stays','/fa/tours','/fa/experiences'])revalidatePath(path,'layout');
}
function failed(error:unknown,data:FormData,version:number){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return reviewFailure(error,data,version);}
export async function createServiceReview(target:ServiceTarget,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireUser();const row=await serviceReviews.create(actor.id,target,{...reviewFields(data),expectedVersion:0});refresh(row.id);return {status:'success',ratingId:row.id};}catch(error){return failed(error,data,0);}
}
export async function editServiceReview(id:string,version:number,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireUser();const row=await serviceReviews.edit(actor.id,id,{...reviewFields(data),expectedVersion:version});refresh(id);return {status:'success',ratingId:row.id};}catch(error){return failed(error,data,version);}
}
export async function hideServiceReview(id:string,version:number,_previous:ReviewFormState,data:FormData):Promise<ReviewFormState>{
 try{const actor=await requireRole('Admin');let reason:string|undefined;for(const [key,value] of data){if(key.startsWith('$ACTION_'))continue;if(key!=='reason'||reason!==undefined||typeof value!=='string'||value.length>500)throw new Error('VALIDATION');reason=value;}await serviceReviews.hide(actor.id,id,{expectedVersion:version,reason});refresh(id);return {status:'success',ratingId:id};}catch(error){return failed(error,data,version);}
}
