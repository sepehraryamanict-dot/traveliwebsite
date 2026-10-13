'use client';
import { useActionState } from 'react';
import { editContentControlled, moveContentControlled, issuePreviewControlled } from '../../app/fa/admin/content/actions';
import type { PageFormState } from '../../modules/content/application/page-form';
import { EditorialAlert } from './page-form';
const idle: PageFormState = {status:'idle'};
export function EditorialForm({ id, version, title, body }: {id:string;version:number;title:string;body:string}) {
  const [state,action,pending] = useActionState(editContentControlled.bind(null,id,version),idle);
  return <form action={action} onReset={event=>event.preventDefault()} className="surface-card my-8 p-6"><fieldset disabled={pending} className="grid gap-5"><EditorialAlert state={state} /><label className="font-bold">عنوان<input name="title" defaultValue={state.values?.title ?? title} required maxLength={180} aria-invalid={!!state.fields?.title} className="field-input mt-2" /></label><label className="font-bold">متن<textarea name="body" defaultValue={state.values?.body ?? body} required maxLength={50000} rows={9} aria-invalid={!!state.fields?.body} className="field-input mt-2" /></label><button className="button-primary justify-self-start">{pending?'در حال ذخیره…':'ذخیره ویرایش'}</button></fieldset></form>;
}
function TransitionForm({id,version,next,label}:{id:string;version:number;next:string;label?:string}) {
  const [state,action,pending]=useActionState(moveContentControlled.bind(null,id,version,next),idle);
  return <form action={action}><EditorialAlert state={state}/><button disabled={pending} className="button-primary">{pending?'در حال تغییر وضعیت…':label ?? next}</button></form>;
}
function PreviewForm({id}:{id:string}) {
  const [state,action,pending]=useActionState(issuePreviewControlled.bind(null,id),idle);
  return <form action={action} className="mt-6"><EditorialAlert state={state}/><button disabled={pending} className="rounded-xl border border-line px-5 py-3 font-bold">{pending?'در حال آماده‌سازی…':'ایجاد لینک پیش‌نمایش'}</button></form>;
}
export function EditorialWorkflow({id,version,state,publishedAt}:{id:string;version:number;state:string;publishedAt:Date|null}) {
  const next=state==='Draft'?'Internal Review':state==='Internal Review'?'Approved':state==='Approved'?'Published':state==='Published'?'Archived':'Draft';
  return <section className="surface-card p-6"><h2 className="mb-5 text-xl font-bold">گردش انتشار</h2><TransitionForm id={id} version={version} next={next}/>{publishedAt && state!=='Published' && <div className="mt-5"><TransitionForm id={id} version={version} next="Archived" label="برداشتن نسخه منتشرشده"/></div>}<PreviewForm id={id}/></section>;
}
