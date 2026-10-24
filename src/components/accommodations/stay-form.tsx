'use client';
import {PlacePicker} from '../destinations/place-picker';
import Link from 'next/link';
import { useActionState } from 'react';
import { createStay, editStay, moveStay } from '../../app/fa/admin/stays/actions';
import { stayTextFields, type StayFormState } from '../../modules/accommodations/application/form-state';
import { stayTypeLabels, amenityLabels, type AccommodationDocument } from '../../modules/accommodations/domain/types';
import { states, transition, type ContentState } from '../../modules/content/domain/workflow';
const labels: Record<ContentState, string> = { Draft: 'پیش‌نویس', 'Internal Review': 'بررسی داخلی', Approved: 'تأییدشده', Published: 'منتشرشده', Archived: 'آرشیوشده' };
function Feedback({ state }: { state: StayFormState }) {
  return state.message ? <div role={state.status === 'error' ? 'alert' : 'status'} className="my-4 rounded-xl border border-line bg-primary-soft p-4 leading-8">{state.message}{state.code === 'CONFLICT' && <button type="button" className="block underline" onClick={() => window.location.reload()}>بازخوانی نسخه جدید (پس از کپی متن)</button>}</div> : null;
}
export function StayForm({ item, media }: { item?: AccommodationDocument; media: { id: string; alt: string }[] }) {
  const [state, action, pending] = useActionState(item ? editStay.bind(null, item.id, item.version) : createStay, { status: 'idle' } as StayFormState);
  const value = (key: string, fallback = '') => state.values?.[key] ?? fallback;
  const groups = [
    { title: 'هویت و معرفی', fields: ['title', 'slug', 'introduction', 'destinationName', 'destinationSlug'] },
    { title: 'منبع و اعتبار اطلاعات', fields: ['sourceDescription', 'checkedDate', 'sourceEvidence'] },
    { title: 'موقعیت و تماس عمومی', fields: ['country', 'province', 'city', 'address', 'latitude', 'longitude', 'publicContact'] },
    { title: 'ظرفیت و شرایط اقامت', fields: ['capacity', 'rooms', 'checkIn', 'checkOut', 'cancellationPolicy', 'paymentPolicy', 'childPolicy', 'petPolicy', 'accessibilityPolicy'] },
  ];
  return <form action={action} onReset={event => event.preventDefault()} className="surface-card mt-7 p-6 sm:p-8"><Feedback state={state} /><fieldset disabled={pending} className="grid min-w-0 gap-7">
    <p className="leading-8 text-muted">نام، شناسه و نوع برای پیش‌نویس لازم است. پیش از انتشار، معرفی، مقصد، منبع و تاریخ بررسی را تکمیل کنید. این بخش رزرو یا موجودی نمی‌فروشد.</p>
    <label className="grid gap-2 font-bold">نوع اقامتگاه<select name="type" className="field-input" defaultValue={value('type', item?.type ?? 'HOTEL')}>{Object.entries(stayTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    <PlacePicker initialIds={item?.destinationPlaceIds} preserved={state.values?.destinationPlaceIds}/>
    {groups.map(group => <section key={group.title} className="grid gap-5 rounded-xl border border-line p-5"><h2 className="text-xl font-bold">{group.title}</h2>{group.fields.map(name => {
      const key = name as keyof typeof stayTextFields; const numeric = ['latitude', 'longitude', 'capacity'].includes(name); const multiline = /introduction|Evidence|Description|address|rooms|Policy|Contact/.test(name);
      const fallback = item?.[key]; const props = { name, id: `stay-${name}`, className: 'field-input', required: ['title', 'slug'].includes(name), defaultValue: value(name, fallback === undefined ? '' : String(fallback)), 'aria-invalid': !!state.fieldErrors?.[name], 'aria-describedby': state.fieldErrors?.[name] ? `stay-error-${name}` : undefined };
      return <div key={name}><label htmlFor={props.id} className="mb-2 block font-bold">{stayTextFields[key]}</label>{multiline ? <textarea {...props} rows={3} maxLength={name === 'introduction' ? 20000 : 4000} /> : <input {...props} type={numeric ? 'number' : name === 'checkedDate' ? 'date' : 'text'} step={numeric && name !== 'capacity' ? 'any' : undefined} maxLength={1000} />}{state.fieldErrors?.[name] && <p id={`stay-error-${name}`} className="mt-2 text-sm">مقدار این فیلد را بررسی کنید.</p>}</div>;
    })}</section>)}
    <fieldset className="rounded-xl border border-line p-5"><legend className="px-2 font-bold">امکانات مستند</legend><div className="flex flex-wrap gap-5">{Object.entries(amenityLabels).map(([key, label]) => <label key={key} className="flex items-center gap-2"><input type="checkbox" name="amenities" value={key} defaultChecked={item?.amenities.includes(key as keyof typeof amenityLabels)} />{label}</label>)}</div></fieldset>
    <section className="grid gap-4 rounded-xl border border-line p-5"><h2 className="text-xl font-bold">درجهٔ رسمی (اختیاری؛ نه امتیاز کاربران)</h2><p className="text-sm leading-7">فقط با مرجع، تاریخ و شواهد معتبر؛ در غیر این صورت همهٔ فیلدها خالی بمانند.</p>{[['gradeStars', 'تعداد ستاره رسمی', String(item?.officialGrade?.stars ?? '')], ['gradeSource', 'مرجع صادرکننده', item?.officialGrade?.source ?? ''], ['gradeDate', 'تاریخ بررسی', item?.officialGrade?.checkedDate ?? ''], ['gradeEvidence', 'شواهد درجه ـ فقط مدیریت', item?.officialGrade?.evidence ?? '']].map(([name, label, fallback]) => <label key={name} className="grid gap-2">{label}<input className="field-input" name={name} type={name === 'gradeStars' ? 'number' : name === 'gradeDate' ? 'date' : 'text'} min={name === 'gradeStars' ? 1 : undefined} max={name === 'gradeStars' ? 5 : undefined} defaultValue={value(name, fallback)} /></label>)}</section>
    <details className="rounded-xl border border-line p-5"><summary className="font-bold">رسانه‌های دارای مجوز و ارجاعات مرتبط</summary><p className="my-4 text-sm leading-8">بارگذاری فایل در این فرم وجود ندارد. رسانهٔ ازپیش‌تأمین‌شدهٔ عمومی را با شناسه و مجوزش ثبت کنید. ترتیب آرایه، ترتیب تصاویر است.</p>{media.length ? <ul className="my-4">{media.map(asset => <li key={asset.id}>{asset.alt} — <code dir="ltr">{asset.id}</code></li>)}</ul> : <p className="my-4">هنوز رسانهٔ عمومی مخصوص اقامتگاه تأمین نشده است؛ انتشار بدون تصویر مجاز است.</p>}<label className="grid gap-2">رسانه‌ها (JSON)<textarea className="field-input" name="media" rows={5} dir="ltr" maxLength={60000} defaultValue={value('media', JSON.stringify(item?.media ?? [], null, 2))} /></label><pre className="my-4 overflow-auto text-xs" dir="ltr">{'[{"mediaId":"ID","alt":"نما","sourceKind":"SUPPLIER","attribution":"میزبان","rightsEvidence":"مجوز انتشار"}]'}</pre><label className="grid gap-2">ارجاع به محتوای موجود (JSON)<textarea className="field-input" name="related" rows={4} dir="ltr" maxLength={60000} defaultValue={value('related', JSON.stringify(item?.related ?? [], null, 2))} /></label><p className="mt-3 text-sm leading-8">قالب: <code dir="ltr">{'[{"kind":"JOURNEY","id":"ID"}]'}</code>. نوع‌های مجاز: JOURNEY، EXPERIENCE، news و tours. مقصد باید پیش از انتشار اقامتگاه، منتشر شده باشد.</p>{(state.fieldErrors?.media || state.fieldErrors?.related) && <p role="alert">اطلاعات JSON رسانه یا ارجاع را بررسی کنید.</p>}</details>
    <button className="button-primary justify-self-start" type="submit">{pending ? 'در حال ذخیره…' : item ? 'ذخیره پیش‌نویس' : 'ایجاد پیش‌نویس'}</button>
  </fieldset></form>;
}
function MoveButton({ item, next }: { item: AccommodationDocument; next: ContentState }) {
  const [state, action, pending] = useActionState(moveStay.bind(null, item.id, item.version, next), { status: 'idle' } as StayFormState);
  return <form action={action}><Feedback state={state} /><button type="submit" disabled={pending} className="button-primary">{pending ? 'در حال ثبت…' : next === 'Archived' ? 'برداشتن از انتشار' : `انتقال به ${labels[next]}`}</button></form>;
}
export function StayWorkflow({ item }: { item: AccommodationDocument }) {
  const nextStates = states.filter(next => { if (next === 'Archived' && item.publishedAt) return true; try { transition(item.state, next, ['Admin']); return true; } catch { return false; } });
  return <section className="surface-card mt-7 p-6"><h2 className="text-xl font-bold">گردش انتشار</h2><p className="my-4">وضعیت: {labels[item.state]} · نسخه {item.version}</p>{item.publishedSlug && <p className="my-4 leading-8">نسخهٔ عمومی مستقل از پیش‌نویس است. <Link className="underline" href={`/fa/stays/${item.publishedSlug}`}>مشاهده نسخه منتشرشده</Link></p>}<div className="flex flex-wrap gap-3">{nextStates.map(next => <MoveButton key={next} item={item} next={next} />)}</div></section>;
}
