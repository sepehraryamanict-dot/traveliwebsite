'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireRole,requireUser} from '../../../../lib/auth/guards';
import {orderOperations,localRefundProvider} from '../../../../modules/commerce/infrastructure/operations-runtime';
import {operationFields,operationFailure,type OperationFormState} from '../../../../modules/commerce/application/operations-form-state';
function failed(error:unknown,data:FormData,submittedVersion?:number|null){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return {...operationFailure(error,data),...(submittedVersion===undefined?{}:{submittedVersion})};}
function refresh(id:string){for(const path of ['/fa/admin/orders',`/fa/admin/orders/${id}`,`/fa/account/orders/${id}`,'/fa/admin/inventory','/fa/cart'])revalidatePath(path);}
export async function movePhysicalOrder(id:string,version:number,next:string,_previous:OperationFormState,data:FormData):Promise<OperationFormState>{
 try{const actor=await requireRole('Admin');await orderOperations.move(actor.id,id,{...operationFields(data,['reason','carrier','tracking','evidence']),expectedVersion:version,next});refresh(id);return {status:'success'};}catch(error){return failed(error,data,version);}
}
export async function requestPhysicalRefund(id:string,version:number|null,_previous:OperationFormState,data:FormData):Promise<OperationFormState>{
 try{const actor=await requireUser();await orderOperations.requestRefund(actor.id,id,{...operationFields(data,['reason']),...(version===null?{}:{expectedVersion:version})});refresh(id);return {status:'success'};}catch(error){return failed(error,data,version);}
}
export async function reviewPhysicalRefund(id:string,version:number,decision:string,_previous:OperationFormState,data:FormData):Promise<OperationFormState>{
 try{const actor=await requireRole('Admin');await orderOperations.reviewRefund(actor.id,id,{...operationFields(data,['reason']),expectedVersion:version,decision});refresh(id);return {status:'success'};}catch(error){return failed(error,data,version);}
}
export async function executePhysicalRefund(id:string,_previous:OperationFormState,data:FormData):Promise<OperationFormState>{
 try{const actor=await requireRole('Admin');operationFields(data,[]);await orderOperations.executeRefund(actor.id,id,localRefundProvider());refresh(id);return {status:'success'};}catch(error){return failed(error,data);}
}
