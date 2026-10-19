'use server';
import {redirect} from 'next/navigation';import {revalidatePath} from 'next/cache';
import {requireRole} from '../../../../lib/auth/guards';
import {photoOffers} from '../../../../modules/commerce/infrastructure/photo-runtime';
import {photoFields,photoDefinitionFields,photoFailure,type PhotoFormState} from '../../../../modules/commerce/application/photo-form-state';
function failed(error:unknown,data:FormData){if(error instanceof Error&&error.message==='AUTH_REQUIRED')redirect('/fa/login');return photoFailure(error,data);}
function refresh(id:string){for(const path of ['/fa/gallery','/fa/admin/photos',`/fa/admin/photos/${id}`])revalidatePath(path);}
export async function createPhoto(_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{
 let id:string;try{const actor=await requireRole('Admin');const {galleryItemId,originalKey,...definition}=photoFields(data,[...photoDefinitionFields,'galleryItemId','originalKey']);const service=photoOffers();const original=await service.registerOriginal(actor.id,originalKey??'');id=(await service.create(actor.id,galleryItemId??'',{...definition,originalMediaId:original.id,currency:process.env.SETTLEMENT_CURRENCY??'IRR'})).id;}catch(error){return failed(error,data);}refresh(id);redirect(`/fa/admin/photos/${id}`);
}
export async function editPhoto(id:string,version:number,originalMediaId:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireRole('Admin');await photoOffers().edit(actor.id,id,version,{...photoFields(data,photoDefinitionFields),originalMediaId,currency:process.env.SETTLEMENT_CURRENCY??'IRR'});refresh(id);return {status:'success'};}catch(error){return {...failed(error,data),submittedVersion:version};}}
export async function movePhoto(id:string,version:number,next:string,_previous:PhotoFormState,data:FormData):Promise<PhotoFormState>{try{const actor=await requireRole('Admin');await photoOffers().move(actor.id,id,{...photoFields(data,['reason']),expectedVersion:version,next});refresh(id);return {status:'success'};}catch(error){return {...failed(error,data),submittedVersion:version};}}
