'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireRole} from '../../../../lib/auth/guards';
import {db} from '../../../../lib/db';
import {contentService} from '../../../../modules/content/infrastructure';
import {states} from '../../../../modules/content/domain/workflow';
import {parseTourForm,tourFormError,type TourFormState} from '../../../../modules/tours/application/form-state';
async function actor(){const user=await requireRole('Admin');return {id:user.id,roles:user.roles.map(x=>x.role)};}
async function check(id:string){const row=await db.content.findUnique({where:{id}});if(!row||row.kind!=='tours')throw new Error('NOT_FOUND');}
function refresh(id?:string){for(const path of ['/fa','/fa/tours','/fa/admin/tours','/fa/admin/content','/sitemap.xml',...(id?['/fa/admin/tours/'+id]:[])])revalidatePath(path);}
export async function createTourControlled(_previous:TourFormState,data:FormData):Promise<TourFormState>{
 let id:string;
 try{const user=await actor();const input=parseTourForm(data);const raw=data.get('slug');const slug=z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).parse(raw);id=(await contentService.create(user,{...input,slug,locale:'fa',kind:'tours'})).id;}catch(error){return tourFormError(error,data);}
 refresh();redirect('/fa/admin/tours/'+id);
}
export async function editTourControlled(id:string,version:number,_previous:TourFormState,data:FormData):Promise<TourFormState>{
 try{const user=await actor();await check(id);z.number().int().positive().parse(version);await contentService.edit(user,id,version,parseTourForm(data));}catch(error){return tourFormError(error,data);}
 refresh(id);return {status:'saved',message:'پیش‌نویس ذخیره شد. برای نمایش عمومی، مراحل انتشار را انجام دهید.'};
}
export async function moveTourControlled(id:string,version:number,next:string,_previous:TourFormState,data:FormData):Promise<TourFormState>{
 try{const user=await actor();await check(id);z.number().int().positive().parse(version);await contentService.move(user,id,version,z.enum(states).parse(next));}catch(error){return tourFormError(error,data);}
 refresh(id);return {status:'saved',message:'وضعیت انتشار به‌روز شد.'};
}
