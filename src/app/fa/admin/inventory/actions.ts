'use server';
import {redirect} from 'next/navigation';import {revalidatePath} from 'next/cache';
import {requireRole} from '../../../../lib/auth/guards';import {commerceService} from '../../../../modules/commerce/infrastructure';
import {readCommerceForm,commerceFormError,type CommerceFormState} from '../../../../modules/commerce/application/form-state';
export async function adjustInventory(productId:string,expectedVersion:number,_previous:CommerceFormState,data:FormData):Promise<CommerceFormState>{try{const user=await requireRole('Admin');const stock=await commerceService.adjustStock({id:user.id,roles:user.roles.map(row=>row.role)},productId,expectedVersion,readCommerceForm(data,'stock'));for(const path of ['/fa/admin/inventory','/fa/cart','/fa/jeweli','/fa/travel-shop'])revalidatePath(path);return {status:'success',version:stock.version};}catch(error){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return commerceFormError(error,data,'stock');}}
