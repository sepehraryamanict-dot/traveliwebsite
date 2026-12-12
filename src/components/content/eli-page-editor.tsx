'use client';
import { useActionState, useState } from 'react';
import { saveEliPage, uploadEliImage } from '../../app/fa/admin/pages/about-eli/actions';
import { type EliPageCopy } from '../../modules/content/domain/eli-page';
import type { PageFormState } from '../../modules/content/application/page-form';
import { EditorialAlert } from './page-form';

function ImageField({image,alt,onChange,onBusy}:{image:string;alt:string;onChange:(image:string,alt:string)=>void;onBusy:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <div className="grid gap-3 rounded-xl border border-line p-4">
  <label>تصویر (JPG، PNG یا WebP؛ حداکثر ۶ مگابایت)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="mt-3 block w-full text-sm" onChange={async event=>{
   const file=event.target.files?.[0];if(!file)return;
   if(file.size>6*1024*1024){setError('حجم تصویر بیشتر از ۶ مگابایت است.');return;}
   setBusy(true);onBusy(true);setError('');try{const data=new FormData();data.set('file',file);const result=await uploadEliImage(data);if(result.path)onChange(result.path,alt);else setError(result.error||'بارگذاری انجام نشد.');}catch{setError('بارگذاری انجام نشد؛ دوباره تلاش کنید.');}finally{setBusy(false);onBusy(false);}
  }}/></label>
  {busy&&<p role="status">در حال آماده‌سازی تصویر…</p>}{error&&<p role="alert">{error}</p>}
  {image&&<><p className="break-all text-xs text-muted" dir="ltr">{image}</p><button type="button" className="justify-self-start text-sm underline" onClick={()=>onChange('',alt)}>برداشتن تصویر این بخش</button></>}
  <label>توضیح تصویر برای دسترس‌پذیری<input value={alt} onChange={e=>onChange(image,e.target.value)} required={!!image} maxLength={300} className="field-input mt-2" /></label>
  <p className="text-xs leading-7 text-muted">پس از بارگذاری، صفحه را ذخیره کنید. تغییر تصویر عمومی پس از انتشار نسخه تازه نمایش داده می‌شود.</p>
 </div>;
}
export function EliPageEditor({id,version,initial}:{id:string|null;version:number;initial:EliPageCopy}){
 const [copy,setCopy]=useState(initial);
 const [uploading,setUploading]=useState(false);
 const [state,action,pending]=useActionState(saveEliPage.bind(null,id,version),{status:'idle'} as PageFormState);
 const patch=(index:number,values:Partial<EliPageCopy['sections'][number]>)=>setCopy(current=>({...current,sections:current.sections.map((s,i)=>i===index?{...s,...values}:s)}));
 const move=(index:number,delta:number)=>setCopy(current=>{const sections=[...current.sections];[sections[index],sections[index+delta]]=[sections[index+delta],sections[index]];return {...current,sections};});
 return <form action={action} className="my-8"><input type="hidden" name="body" value={JSON.stringify(copy)}/><fieldset disabled={pending||uploading} className="grid gap-6"><EditorialAlert state={state}/>
  <section className="surface-card grid gap-5 p-6"><h2 className="text-2xl font-bold">آغاز روایت</h2><label>تیتر اصلی<input value={copy.hero.title} onChange={e=>setCopy({...copy,hero:{...copy.hero,title:e.target.value}})} required maxLength={140} className="field-input mt-2"/></label><label>معرفی کوتاه<textarea value={copy.hero.intro} onChange={e=>setCopy({...copy,hero:{...copy.hero,intro:e.target.value}})} rows={4} maxLength={2000} className="field-input mt-2"/></label><ImageField onBusy={setUploading} image={copy.hero.image} alt={copy.hero.alt} onChange={(image,alt)=>setCopy(current=>({...current,hero:{...current.hero,image,alt}}))}/></section>
  <section className="surface-card grid gap-5 p-6"><h2 className="text-xl font-bold">عکس ۲؛ قاب کوچک کنار پرتره</h2><p className="text-sm leading-8 text-muted">عکس افقی ۳:۲ از الی هنگام قدم‌زدن یا تماشای مقصد؛ برای قاب کوچک کلاژ آغاز صفحه.</p><ImageField onBusy={setUploading} image={copy.hero.secondaryImage} alt={copy.hero.secondaryAlt} onChange={(secondaryImage,secondaryAlt)=>setCopy(current=>({...current,hero:{...current.hero,secondaryImage,secondaryAlt}}))}/></section>
  {copy.sections.map((section,index)=><section key={section.id} className="surface-card grid gap-5 p-6"><div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">{section.title}</h2><div className="flex gap-3"><button type="button" disabled={index===0} onClick={()=>move(index,-1)} aria-label={`انتقال ${section.title} به بالا`} className="rounded-lg border border-line px-3 py-2 disabled:opacity-40">بالا</button><button type="button" disabled={index===copy.sections.length-1} onClick={()=>move(index,1)} aria-label={`انتقال ${section.title} به پایین`} className="rounded-lg border border-line px-3 py-2 disabled:opacity-40">پایین</button></div></div><label className="flex items-center gap-3"><input type="checkbox" checked={section.enabled} onChange={e=>patch(index,{enabled:e.target.checked})}/>نمایش این بخش</label><label>عنوان<input required value={section.title} onChange={e=>patch(index,{title:e.target.value})} maxLength={140} className="field-input mt-2"/></label><label>متن<textarea value={section.body} onChange={e=>patch(index,{body:e.target.value})} maxLength={6000} rows={5} className="field-input mt-2"/></label><ImageField onBusy={setUploading} image={section.image} alt={section.alt} onChange={(image,alt)=>patch(index,{image,alt})}/>{section.id==='story'&&<p className="text-sm leading-8 text-muted">داستان واقعی شروع مسیر الی را اینجا بنویسید؛ متن اولیه صرفاً پیشنهاد نگارشی است.</p>}{section.id==='selected'&&<div className="grid gap-4"><p className="text-sm leading-8">حداکثر سه روایت واقعاً مرتبط با الی انتخاب کنید. تا زمان انتخاب، این بخش در صفحه عمومی پنهان است.</p>{copy.selected.map((item,i)=><div key={i} className="grid gap-3 rounded-xl border border-line p-4"><label>عنوان روایت<input required maxLength={140} value={item.title} onChange={e=>setCopy({...copy,selected:copy.selected.map((r,j)=>j===i?{...r,title:e.target.value}:r)})} className="field-input mt-2"/></label><label>نشانی داخلی روایت<input required dir="ltr" value={item.href} onChange={e=>setCopy({...copy,selected:copy.selected.map((r,j)=>j===i?{...r,href:e.target.value}:r)})} placeholder="/fa/journeys/example" className="field-input mt-2"/></label><button type="button" className="justify-self-start underline" onClick={()=>setCopy({...copy,selected:copy.selected.filter((_,j)=>j!==i)})}>حذف از منتخب‌ها</button></div>)}{copy.selected.length<3&&<button type="button" className="justify-self-start underline" onClick={()=>setCopy({...copy,selected:[...copy.selected,{title:'',href:''}]})}>افزودن روایت منتخب</button>}</div>}</section>)}
  <button className="button-primary justify-self-start">{pending?'در حال ذخیره…':'ذخیره پیش‌نویس درباره الی'}</button>
 </fieldset></form>;
}
