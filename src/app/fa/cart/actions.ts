'use server';
import {redirect} from 'next/navigation';import {revalidatePath} from 'next/cache';
import {requireUser} from '../../../lib/auth/guards';
import {commerceService} from '../../../modules/commerce/infrastructure';
import {readCommerceForm,commerceFormError,type CommerceFormState} from '../../../modules/commerce/application/form-state';
import {z} from 'zod';
async function actor(){const verified=await requireUser();return {id:verified.id,roles:verified.roles.map(row=>row.role)};}
function failure(error:unknown,data:FormData,operation:string){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return commerceFormError(error,data,operation);}
export async function addToCart(productId:string,_previous:CommerceFormState,data:FormData):Promise<CommerceFormState>{try{const verified=await actor();const version=await commerceService.add(verified,productId,readCommerceForm(data,'quantity'));revalidatePath('/fa/cart');return {status:'success',version};}catch(error){return failure(error,data,'add');}}
export async function changeCart(productId:string,expectedVersion:number,_previous:CommerceFormState,data:FormData):Promise<CommerceFormState>{try{const verified=await actor();const version=await commerceService.change(verified,productId,expectedVersion,readCommerceForm(data,'quantity'));revalidatePath('/fa/cart');return {status:'success',version};}catch(error){return failure(error,data,'change');}}
export async function removeCart(productId:string,expectedVersion:number,_previous:CommerceFormState,data:FormData):Promise<CommerceFormState>{try{const verified=await actor();z.object({}).strict().parse(Object.fromEntries([...data].filter(([key])=>!key.startsWith('$ACTION_'))));const version=await commerceService.remove(verified,productId,expectedVersion);revalidatePath('/fa/cart');return {status:'success',version};}catch(error){return failure(error,data,'remove');}}
