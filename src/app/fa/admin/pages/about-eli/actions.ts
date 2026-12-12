'use server';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { contentService } from '../../../../../modules/content/infrastructure';
import { eliPageSchema, serializeEliPage } from '../../../../../modules/content/domain/eli-page';
import { pageFormError, type PageFormState } from '../../../../../modules/content/application/page-form';

export async function saveEliPage(id:string|null,version:number,_previous:PageFormState,data:FormData):Promise<PageFormState>{
 try{
  const user=await requireRole('Admin');
  const actor={id:user.id,roles:user.roles.map(item=>item.role)};
  let raw:unknown;try{raw=JSON.parse(String(data.get('body')));}catch{return {status:'error',code:'VALIDATION'};}
  const result=eliPageSchema.safeParse(raw);if(!result.success)return {status:'error',code:'VALIDATION'};
  const body=serializeEliPage(result.data);
  if(id){
   const row=await db.content.findUnique({where:{id},select:{kind:true,slug:true}});
   if(row?.kind!=='page'||row.slug!=='about-eli')return {status:'error',code:'FORBIDDEN'};
   await contentService.edit(actor,id,version,{title:'درباره الی',body});
  }else await contentService.create(actor,{kind:'page',locale:'fa',slug:'about-eli',title:'درباره الی',body});
 }catch(error){return pageFormError(error,data);}
 revalidatePath('/fa/admin/pages');revalidatePath('/fa/admin/pages/about-eli');
 redirect('/fa/admin/pages/about-eli?saved=1');
}

export async function uploadEliImage(data:FormData):Promise<{path?:string;error?:string}>{
 try{
  await requireRole('Admin');
  const file=data.get('file');
  if(!(file instanceof File)||file.size===0||file.size>6*1024*1024)return {error:'تصویر باید کمتر از ۶ مگابایت باشد.'};
  const bytes=Buffer.from(await file.arrayBuffer());
  const image=sharp(bytes,{limitInputPixels:40_000_000});
  const meta=await image.metadata();
  if(!meta.format||!['jpeg','png','webp'].includes(meta.format))return {error:'تصویر JPG، PNG یا WebP انتخاب کنید.'};
  const name=`eli-${randomUUID()}.webp`;
  const folder=join(process.cwd(),'public','images','about','uploads');
  const output=await image.rotate().resize({width:1800,withoutEnlargement:true}).webp({quality:88}).toBuffer();
  await mkdir(folder,{recursive:true});await writeFile(join(folder,name),output,{flag:'wx'});
  return {path:`/images/about/uploads/${name}`};
 }catch{return {error:'بارگذاری تصویر انجام نشد. دسترسی و فایل انتخابی را بررسی کنید.'};}
}
