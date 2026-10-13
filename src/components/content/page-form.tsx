'use client';
import { useActionState } from 'react';
import { createPage } from '../../app/fa/admin/pages/actions';
import { pageDefinitions, type PageSlug } from '../../modules/content/domain/pages';
import type { PageFormState } from '../../modules/content/application/page-form';
export function EditorialAlert({ state }: { state: PageFormState }) {
  if (state.status !== 'error') return null;
  const text = state.code === 'DUPLICATE' ? 'این صفحه قبلاً ساخته شده است. آن را از فهرست صفحات باز کنید؛ متن واردشده حفظ شده است.' : state.code === 'CONFLICT' ? 'نسخهٔ جدیدتری ثبت شده است. متن شما حفظ شده؛ پیش از تلاش دوباره، نسخهٔ جدید را بررسی کنید.' : state.code === 'FORBIDDEN' ? 'اجازهٔ انجام این عملیات را ندارید.' : state.code === 'VALIDATION' ? 'اطلاعات فرم را بررسی کنید؛ عنوان و متن باید کامل باشند.' : 'ذخیره‌سازی انجام نشد. کمی بعد دوباره تلاش کنید.';
  return <div role="alert" className="mb-5 rounded-xl border border-line bg-accent/20 p-5 leading-8">{text}{state.code === 'CONFLICT' && <button type="button" className="mt-3 block font-bold underline" onClick={()=>window.location.reload()}>بازخوانی نسخهٔ جدید</button>}</div>;
}
export function PageCreateForm({ slots }: { slots: PageSlug[] }) {
  const [state,action,pending] = useActionState(createPage,{status:'idle'} as PageFormState);
  if (!slots.length) return null;
  return <form action={action} onReset={event=>event.preventDefault()} className="surface-card mt-8 p-6"><h2 className="text-xl font-bold">ساخت پیش‌نویس صفحه</h2><p className="mt-3 text-sm leading-7 text-muted">متن تأییدشدهٔ برند یا راه‌های رسمی ارتباط را وارد کنید. انتشار پس از بررسی و تأیید در ویرایشگر انجام می‌شود.</p><fieldset disabled={pending} className="mt-6 grid gap-5"><EditorialAlert state={state} /><label className="font-bold">صفحه<select name="slug" defaultValue={state.values?.slug ?? slots[0]} className="field-input mt-2">{slots.map(slug=><option key={slug} value={slug}>{pageDefinitions[slug].title}</option>)}</select></label><label className="font-bold">عنوان صفحه<input name="title" required maxLength={180} defaultValue={state.values?.title ?? ''} aria-invalid={!!state.fields?.title} className="field-input mt-2" /></label><label className="font-bold">متن صفحه<textarea name="body" required maxLength={50000} rows={8} defaultValue={state.values?.body ?? ''} aria-invalid={!!state.fields?.body} className="field-input mt-2" /></label><button className="button-primary justify-self-start">{pending?'در حال ذخیره…':'ایجاد پیش‌نویس صفحه'}</button></fieldset></form>;
}
