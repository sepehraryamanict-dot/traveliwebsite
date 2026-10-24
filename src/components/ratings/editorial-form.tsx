'use client';
import Link from 'next/link';
import {useActionState} from 'react';
import {editorialAction} from '../../app/fa/admin/editorial/actions';
import type {EditorialCommand,EditorialFormState} from '../../modules/ratings/domain/editorial-form-state';
const messages:Record<string,string>={AUTH_REQUIRED:'دوباره وارد حساب شوید.',FORBIDDEN:'دسترسی مدیریت تحریریه ندارید.',ELI_APPROVAL_REQUIRED:'تأیید نهایی فقط با حساب پیکربندی‌شدهٔ خود الی مجاز است.',CONFLICT:'نسخه تغییر کرده است؛ صفحه را تازه کنید و تغییرات خود را دوباره تطبیق دهید.',VALIDATION:'ساختار JSON یا فیلدهای ارسالی معتبر نیست.',CRITICAL_GATE:'معیار حیاتی تأیید نشده؛ نشان قابل انتشار نیست.',INCOMPLETE_EVALUATION:'پوشش، معیار اجباری یا شواهد ارزیابی کامل نیست.'};
export function EditorialForm({command,definition,label,help}:{command:EditorialCommand;definition?:unknown;label:string;help?:string}){
 const [state,action,pending]=useActionState(editorialAction.bind(null,command),{status:'idle'} as EditorialFormState);
 const profile=command.operation.includes('profile');
 return <form action={action} className="surface-card mt-6 p-6"><fieldset disabled={pending||state.status==='success'}><legend className="text-xl font-bold">{label}</legend>{help&&<p className="mt-4 whitespace-pre-wrap leading-8 text-muted">{help}</p>}{command.operation.startsWith('save-')&&<label className="mt-5 block font-bold">تعریف JSON (شواهد خصوصی در خروجی عمومی نمایش داده نمی‌شود)<textarea name="definition" required maxLength={60000} rows={20} dir="ltr" defaultValue={JSON.stringify(definition??{},null,2)} className="field-input mt-3 w-full font-mono text-sm"/></label>}<button className="button-primary mt-5" disabled={pending||state.status==='success'}>{pending?'در حال ثبت…':label}</button></fieldset>{state.status==='error'&&<p role="alert" className="mt-4 leading-8">{messages[state.code??'']??'عملیات انجام نشد؛ داده، تاریخ‌ها، وابستگی‌ها و دسترسی را بررسی کنید.'}</p>}{state.status==='success'&&<p role="status" className="mt-4">نسخهٔ {state.version} ثبت شد. <Link href={`/fa/admin/editorial/${profile?'profiles/':''}${state.id}`} className="underline">بازکردن نسخهٔ تازه</Link></p>}</form>;
}
