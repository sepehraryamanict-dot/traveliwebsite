'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireRole} from '../../../../lib/auth/guards';
import {narrativeRepository,narrativeService} from '../../../../modules/narrative/infrastructure';
import {readNarrativeForm,narrativeFormError,type NarrativeFormState} from '../../../../modules/narrative/application/form-state';
import type {NarrativeState} from '../../../../modules/narrative/domain/workflow';
import {correlationId,logEvent} from '../../../../lib/observability/logging';
function failure(error:unknown,data:FormData,operation:'create'|'edit'|'move'){const state=narrativeFormError(error,data);if(state.code==='UNKNOWN')logEvent('error','narrative_admin_failure',{operation,requestId:correlationId(null)});return state;}
async function actor(){const user=await requireRole('Admin');return {id:user.id,roles:user.roles.map(item=>item.role)};}
function refresh(id:string){revalidatePath('/fa/admin/narratives');revalidatePath(`/fa/admin/narratives/${id}`);}
export async function createNarrative(_previous:NarrativeFormState,data:FormData):Promise<NarrativeFormState>{
 let id:string;try{const verified=await actor();id=(await narrativeService.create(verified,readNarrativeForm(data))).id;}catch(error){return failure(error,data,'create');}
 refresh(id);redirect(`/fa/admin/narratives/${id}`);
}
export async function editNarrative(id:string,version:number,_previous:NarrativeFormState,data:FormData):Promise<NarrativeFormState>{
 try{const verified=await actor();const current=await narrativeRepository.get(id);await narrativeService.edit(verified,id,version,readNarrativeForm(data,current.kind));}catch(error){return failure(error,data,'edit');}refresh(id);return {status:'idle'};
}
export async function moveNarrative(id:string,version:number,next:NarrativeState,_previous:NarrativeFormState,data:FormData):Promise<NarrativeFormState>{
 try{const verified=await actor();await narrativeService.move(verified,id,version,next);}catch(error){return failure(error,data,'move');}refresh(id);return {status:'idle'};
}
