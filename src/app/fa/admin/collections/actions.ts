'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireRole} from '../../../../lib/auth/guards';
import {collectionService} from '../../../../modules/collections/infrastructure';
import {readCollectionForm,collectionFormError,type CollectionFormState} from '../../../../modules/collections/application/form-state';
import type {ContentState} from '../../../../modules/content/domain/workflow';
async function actor(){const user=await requireRole('Admin');return {id:user.id,roles:user.roles.map(row=>row.role)};}
function refresh(id:string){revalidatePath('/fa/admin/collections');revalidatePath(`/fa/admin/collections/${id}`);revalidatePath(`/fa/admin/collections/${id}/preview`);}
export async function createCollection(_previous:CollectionFormState,data:FormData):Promise<CollectionFormState>{
 let id:string;try{id=(await collectionService.create(await actor(),readCollectionForm(data))).id;}catch(error){return collectionFormError(error,data);}refresh(id);redirect(`/fa/admin/collections/${id}`);
}
export async function editCollection(id:string,expectedVersion:number,_previous:CollectionFormState,data:FormData):Promise<CollectionFormState>{
 try{await collectionService.edit(await actor(),id,expectedVersion,readCollectionForm(data));}catch(error){return collectionFormError(error,data);}refresh(id);return {status:'idle'};
}
export async function moveCollection(id:string,expectedVersion:number,next:ContentState,_previous:CollectionFormState,data:FormData):Promise<CollectionFormState>{
 try{await collectionService.move(await actor(),id,expectedVersion,next);}catch(error){return collectionFormError(error,data);}refresh(id);return {status:'idle'};
}
