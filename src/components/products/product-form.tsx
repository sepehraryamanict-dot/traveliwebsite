'use client';
import {PlacePicker} from '../destinations/place-picker';
import { useActionState, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { createProduct, editProduct, moveProduct } from '../../app/fa/admin/products/actions';
import { productStateLabels, type ProductFormState } from '../../modules/products/application/form-state';
import { states, transition, type ContentState } from '../../modules/content/domain/workflow';
import { storefrontPaths, type ProductDocument, type Storefront } from '../../modules/products/domain/types';
type Category = { id: string; storefront: Storefront; name: string; parentId?:string|null;sortOrder?:number };
type Props = { product?: ProductDocument; categories: Category[]; media: { id: string; alt: string; storefront: Storefront }[]; currency: string };
function Alert({ state }: { state: ProductFormState }) {
  if (state.status !== 'error') return null;
  return <div role="alert" className="mb-6 rounded-xl border border-ink bg-accent/20 p-4 text-sm leading-7">{state.code === 'CONFLICT' ? 'نسخه جدیدتری ثبت شده است. متن شما حفظ شده؛ برای بررسی تغییرات، نسخه جدید را بازخوانی کنید.' : state.code === 'FORBIDDEN' ? 'اجازه انجام این عملیات را ندارید.' : 'اطلاعات فرم را بررسی کنید؛ تغییرات ذخیره نشده است.'}{state.fieldErrors?.form?.map(text => <p key={text}>{text}</p>)}{state.code === 'CONFLICT' && <button type="button" className="mt-3 block font-bold underline" onClick={() => window.location.reload()}>بازخوانی نسخه جدید</button>}</div>;
}
export function ProductForm({ product, categories:sourceCategories, media, currency }: Props) {
  const categories=[...sourceCategories].sort((a,b)=>(a.sortOrder??0)-(b.sortOrder??0)||a.name.localeCompare(b.name)).map(category=>({...category,name:category.parentId?`${sourceCategories.find(parent=>parent.id===category.parentId)?.name??''} / ${category.name}`:category.name}));
  const action = product ? editProduct.bind(null, product.id, product.version) : createProduct;
  const [state, submit, pending] = useActionState(action, { status: 'idle' } as ProductFormState);
  const [storefront, setStorefront] = useState<Storefront>(product?.storefront ?? 'JEWELI');
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '');
  const [mediaId, setMediaId] = useState(product?.mediaId ?? '');
  const [souvenirKind, setSouvenirKind] = useState(product?.souvenir?.kind ?? 'HANDCRAFT');
  const value = (key: string, fallback: string = '') => state.values?.[key] ?? fallback;
  const field = (name: string, label: string, input: ReactNode) => <div><label htmlFor={`product-${name}`} className="mb-2 block text-sm font-bold">{label}</label>{input}{state.fieldErrors?.[name]?.map(text => <p key={text} id={`error-${name}`} className="mt-2 text-sm font-bold">{text}</p>)}</div>;
  const attributes = (name: string) => ({ id: `product-${name}`, name, 'aria-invalid': !!state.fieldErrors?.[name], 'aria-describedby': state.fieldErrors?.[name] ? `error-${name}` : undefined, className: 'field-input' });
  // React's action reset also clears select controls after handled validation errors.
  return <form action={submit} onReset={event => event.preventDefault()} className="surface-card mt-7 p-6 sm:p-8"><Alert state={state} /><fieldset disabled={pending} className="grid min-w-0 gap-5">
    {product ? <dl className="grid gap-4 rounded-xl bg-surface p-4 sm:grid-cols-2"><div><dt className="text-sm text-muted">مجموعه</dt><dd className="mt-1 font-bold">{storefront === 'SOUVENIR_SHOP' ? 'سوغات' : storefront === 'JEWELI' ? 'جوولی' : 'تجهیزات سفر'}</dd></div><div><dt className="text-sm text-muted">شناسه کالا (SKU)</dt><dd dir="ltr" className="mt-1 break-all text-right font-bold">{product.sku}</dd></div></dl> : <div className="grid gap-5 sm:grid-cols-2">{field('storefront', 'مجموعه', <select {...attributes('storefront')} value={storefront} onChange={event => { setStorefront(event.target.value as Storefront); setCategoryId(''); setMediaId(''); }}><option value="JEWELI">جوولی</option><option value="TRAVEL_SHOP">تجهیزات سفر</option><option value="SOUVENIR_SHOP">سوغات</option></select>)}{field('sku', 'شناسه کالا (SKU)', <input {...attributes('sku')} required maxLength={80} dir="ltr" defaultValue={value('sku')} />)}</div>}
    <div className="grid gap-5 sm:grid-cols-2">{field('categoryId', 'دسته‌بندی', <select {...attributes('categoryId')} required value={categoryId} onChange={event => setCategoryId(event.target.value)}><option value="">انتخاب دسته‌بندی</option>{categories.filter(category => category.storefront === storefront).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>)}{field('slug', 'شناسه URL', <input {...attributes('slug')} required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" dir="ltr" defaultValue={value('slug', product?.slug)} />)}</div>
    {storefront==='SOUVENIR_SHOP'&&<PlacePicker initialIds={product?.souvenir?.destinationPlaceIds} preserved={state.values?.destinationPlaceIds}/>}
    {field('title', 'عنوان', <input {...attributes('title')} required maxLength={180} defaultValue={value('title', product?.title)} />)}
    {field('body', 'توضیحات', <textarea {...attributes('body')} required maxLength={50000} rows={5} defaultValue={value('body', product?.body)} />)}
    {storefront === 'SOUVENIR_SHOP' && <section className="grid gap-5 rounded-xl border border-ink/20 p-5"><h2 className="text-xl font-bold">منشأ و هویت سوغات</h2><p className="text-sm leading-7">ثبت اطلاعات به معنی تأیید اصالت نیست. ادعای تأییدشده باید شاهد قابل بررسی داشته باشد.</p>{([
      ['destinationSlug', 'شناسه مقصد (حروف لاتین)', true], ['destinationName', 'نام مقصد', true], ['maker', 'سازنده یا تولیدکننده', true], ['originStory', 'روایت مبدأ', true], ['productionMethod', 'روش ساخت یا تولید', true], ['authenticityEvidence', 'شواهد اصالت', false],
    ] as const).map(([name, label, required]) => <div key={name}>{field(name, label, <textarea {...attributes(name)} required={required} rows={name === 'originStory' ? 3 : 2} defaultValue={value(name, product?.souvenir?.[name])} />)}</div>)}
      {field('souvenirKind', 'نوع سوغات', <select {...attributes('souvenirKind')} value={souvenirKind} onChange={event => setSouvenirKind(event.target.value as typeof souvenirKind)}>{Object.entries({ HANDCRAFT: 'صنایع دستی', REGIONAL_GIFT: 'هدیه محلی', FOOD: 'خوراکی', LOCAL_ART: 'هنر محلی', CULTURAL: 'فرهنگی', LIMITED_COLLECTION: 'مجموعه محدود', MEMORABILIA: 'یادگاری' }).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>)}
      {field('authenticityStatus', 'وضعیت بررسی اصالت', <select {...attributes('authenticityStatus')} defaultValue={value('authenticityStatus', product?.souvenir?.authenticityStatus ?? 'UNVERIFIED')}><option value="UNVERIFIED">تأیید نشده</option><option value="VERIFIED">تأیید شده با شواهد</option></select>)}
      {souvenirKind === 'FOOD' && <div className="grid gap-5"><p className="text-sm">برای انتشار خوراکی، تکمیل تمام اطلاعات زیر الزامی است؛ پیش‌نویس می‌تواند ناقص باشد.</p>{Object.entries({ ingredients: 'مواد تشکیل‌دهنده', allergens: 'مواد حساسیت‌زا (یا تصریح عدم وجود)', netWeight: 'وزن خالص', bestBeforeOrShelfLife: 'تاریخ مصرف یا مدت ماندگاری' }).map(([name, label]) => <div key={name}>{field(name, label, <input {...attributes(name)} defaultValue={value(name, product?.souvenir?.food?.[name as keyof NonNullable<typeof product.souvenir.food>])} />)}</div>)}</div>}
    </section>}
    <div className="grid gap-5 sm:grid-cols-2">{field('priceMinor', 'قیمت', <input {...attributes('priceMinor')} inputMode="numeric" maxLength={19} dir="ltr" defaultValue={value('priceMinor', product?.priceMinor)} />)}{field('brand', 'برند', <input {...attributes('brand')} maxLength={180} defaultValue={value('brand', product?.brand)} />)}</div><p className="text-sm text-muted">واحد قیمت: {currency === 'IRR' ? 'ریال' : currency}. مبلغ اختیاری است و باید عدد صحیح باشد.</p>
    {field('mediaId', 'رسانه عمومی', <select {...attributes('mediaId')} value={mediaId} onChange={event => setMediaId(event.target.value)}><option value="">بدون رسانه</option>{media.filter(item => item.storefront === storefront).map(item => <option key={item.id} value={item.id}>{item.alt}</option>)}</select>)}
    {field('warranty', 'اطلاعات ضمانت', <textarea {...attributes('warranty')} maxLength={2000} rows={3} defaultValue={value('warranty', product?.warranty)} />)}
    {field('specifications', 'مشخصات محصول', <textarea {...attributes('specifications')} maxLength={20000} rows={4} dir="ltr" defaultValue={value('specifications', JSON.stringify(product?.specifications ?? [], null, 2))} />)}<p className="text-sm leading-7 text-muted">حداکثر ۲۰ مشخصه با کلیدهای یکتا؛ قالب: <code dir="ltr">{'[{"key":"جنس","value":"نمونه"}]'}</code></p>
    <button className="button-primary justify-self-start" type="submit">{pending ? 'در حال ذخیره…' : product ? 'ذخیره تغییرات' : 'ایجاد پیش‌نویس'}</button>
  </fieldset></form>;
}
const moveLabels: Record<ContentState, string> = { Draft: 'بازگرداندن به پیش‌نویس', 'Internal Review': 'ارسال برای بررسی', Approved: 'تأیید محصول', Published: 'انتشار محصول', Archived: 'برداشتن از انتشار' };
function MoveButton({ product, next }: { product: ProductDocument; next: ContentState }) {
  const [state, action, pending] = useActionState(moveProduct.bind(null, product.id, product.version, next), { status: 'idle' } as ProductFormState);
  return <form action={action}><Alert state={state} /><button disabled={pending} className="button-primary" type="submit">{pending ? 'در حال تغییر وضعیت…' : moveLabels[next]}</button></form>;
}
export function ProductWorkflow({ product }: { product: ProductDocument }) {
  const nextStates = states.filter(next => { if (next === 'Archived' && product.publishedAt) return true; try { transition(product.state, next, ['Admin']); return true; } catch { return false; } });
  return <section className="surface-card mt-7 p-6"><h2 className="text-xl font-bold">گردش انتشار</h2><p className="mt-3">وضعیت: <strong>{productStateLabels[product.state]}</strong> · نسخه {new Intl.NumberFormat('fa-IR').format(product.version)}</p>{product.publishedAt && <p className="mt-3 text-sm leading-7 text-muted">نسخه منتشرشده فعال است. ویرایش پیش‌نویس تا انتشار مجدد در سایت عمومی دیده نمی‌شود.</p>}{product.publishedSlug && <Link className="mt-3 inline-block font-bold underline" href={`${storefrontPaths[product.storefront]}/${product.publishedSlug}`}>مشاهده نسخه منتشرشده</Link>}<div className="mt-5 flex flex-wrap gap-3">{nextStates.map(next => <MoveButton key={next} product={product} next={next} />)}</div></section>;
}
