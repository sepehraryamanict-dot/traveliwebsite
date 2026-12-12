'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ScalesIcon as Scales} from '@phosphor-icons/react/dist/ssr/Scales';
import {ArrowRightIcon as ArrowRight} from '@phosphor-icons/react/dist/ssr/ArrowRight';
import {TrashIcon as Trash} from '@phosphor-icons/react/dist/ssr/Trash';
import {XIcon as X} from '@phosphor-icons/react/dist/ssr/X';
import {RulerIcon as Ruler} from '@phosphor-icons/react/dist/ssr/Ruler';
import {StackIcon as Stack} from '@phosphor-icons/react/dist/ssr/Stack';
import {ShieldCheckIcon as ShieldCheck} from '@phosphor-icons/react/dist/ssr/ShieldCheck';
import {TagIcon as Tag} from '@phosphor-icons/react/dist/ssr/Tag';
import {StarIcon as Star} from '@phosphor-icons/react/dist/ssr/Star';
import {CheckCircleIcon as CheckCircle} from '@phosphor-icons/react/dist/ssr/CheckCircle';
import {CubeIcon as Cube} from '@phosphor-icons/react/dist/ssr/Cube';
import {MountainsIcon as Mountains} from '@phosphor-icons/react/dist/ssr/Mountains';
import {CompassIcon as Compass} from '@phosphor-icons/react/dist/ssr/Compass';
import {storefrontPaths} from '../../modules/products/domain/types';
import type {ComparisonData,ComparisonItem} from '../../modules/products/application/comparison';
import {formatProductPrice} from '../../modules/seo/product-data';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
import {AddCartForm} from '../commerce/cart-forms';
import {EquipmentProductVisual} from './equipment-product-visual';
import {comparisonRows,rowHasDifferences} from './comparison-rows';

function MetricIcon({label}:{label:string}){const Icon=/وزن|ابعاد|اندازه/.test(label)?Ruler:/ظرفیت|حجم/.test(label)?Stack:/ضمانت|نشان/.test(label)?ShieldCheck:/قیمت/.test(label)?Tag:/نظر|امتیاز|معیار الی/.test(label)?Star:/موجودی/.test(label)?CheckCircle:/کاربرد|مناسب/.test(label)?Mountains:Cube;return <Icon size={24} aria-hidden="true"/>;}

export function equipmentTechnicalRows(items:ComparisonItem[]):string[][]{const keys=[...new Set(items.flatMap(item=>item.product.specifications.map(spec=>spec.key)))];return (keys.length?keys:['وزن','ظرفیت','جنس پارچه','ابعاد','سیستم پشتی','کاور باران','مناسب برای']).map(key=>[key,...items.map(item=>item.product.specifications.find(spec=>spec.key===key)?.value||'ثبت نشده')]);}

export function EquipmentComparison({data}:{data:ComparisonData}){
 const [differencesOnly,setDifferencesOnly]=useState(false);
 const {items,status}=data, ids=items.map(i=>i.product.id);
 const candidates=data.candidates.filter(p=>!ids.includes(p.id)&&(!items.length||p.storefront==='TRAVEL_SHOP'));
 const extraRows=comparisonRows(items.map(item=>({...item,product:{...item.product,specifications:[]}}))).filter(([, ...values])=>!differencesOnly||rowHasDifferences(values));
 const rows=equipmentTechnicalRows(items).filter(([, ...values])=>!differencesOnly||rowHasDifferences(values));
 const candidateForm=<form action="/fa/compare" method="get" className="equipment-comparison__selection equipment-comparison__panel"><div><h2>{ids.length?'محصول هم‌دستهٔ بعدی':'محصولی برای مقایسه انتخاب کن'}</h2><p>انتخاب شما در لینک این صفحه نگه داشته می‌شود.</p></div>{ids.map(id=><input key={id} type="hidden" name="ids" value={id}/>)}{candidates.length?<><label>محصول منتشرشده<select name="ids" required defaultValue=""><option value="" disabled>انتخاب محصول</option>{candidates.map(p=><option key={p.id} value={p.id}>{categoryDisplayName({storefront:p.storefront,slug:p.categorySlug,name:p.categoryName})} — {p.title}</option>)}</select></label><button className="button-primary">افزودن به مقایسه</button></>:<p>محصول منتشرشدهٔ دیگری برای این انتخاب موجود نیست. <Link href="/fa/compare">تغییر انتخاب</Link></p>}</form>;
 return <main id="main" className="equipment-comparison" dir="rtl">
  <header className="equipment-comparison__header">
   <div className="equipment-comparison__intro"><Scales size={38} aria-hidden="true"/><div><h1>مقایسه محصولات</h1><p>تفاوت‌ها را ببین؛ همراه مناسب مسیرت را انتخاب کن.</p></div></div>
   <div className="equipment-comparison__tools"><label className="equipment-comparison__toggle"><input type="checkbox" checked={differencesOnly} onChange={e=>setDifferencesOnly(e.target.checked)} disabled={items.length<2}/><span aria-hidden="true"/>فقط تفاوت‌ها</label><span>{items.length.toLocaleString('fa-IR')} محصول انتخاب شده</span><Link href="/fa/compare" className="equipment-comparison__control"><Trash size={19} aria-hidden="true"/>پاک کردن مقایسه</Link></div>
  </header>
  {status==='invalid'?<section className="equipment-comparison__panel" role="alert"><h2>انتخاب‌ها قابل مقایسه نیستند</h2><p>محصول‌های منتشرشده از یک فروشگاه و دقیقاً یک دسته انتخاب کنید.</p><Link href="/fa/compare" className="equipment-comparison__control">انتخاب دوباره</Link></section>:<>
  {status==='selecting'&&<p role="status" className="equipment-comparison__notice">{items.length?'برای دیدن تفاوت‌ها یک محصول هم‌دستهٔ دیگر اضافه کنید.':'برای شروع، دو تا چهار محصول هم‌دسته انتخاب کنید.'}</p>}
  {items.length>0&&<><p className="equipment-comparison__hint">برای دیدن همهٔ ستون‌ها در موبایل، جدول را افقی جابه‌جا کنید.</p><div className="equipment-comparison__scroll" data-product-count={items.length} tabIndex={0} role="region" aria-label="جدول مقایسهٔ تجهیزات سفر"><table><caption className="sr-only">مقایسه مشخصات، نظر خریداران و ارزیابی مستقل الی</caption><thead><tr><th scope="col" className="equipment-comparison__criterion"><span className="sr-only">معیار مقایسه</span></th>{items.map(({product:p},productIndex)=><th scope="col" key={p.id} className={`equipment-comparison__product${productIndex===0?' equipment-comparison__product--featured':''}`}><div className="equipment-comparison__card"><Link href={ids.length>1?`/fa/compare?ids=${encodeURIComponent(ids.filter(id=>id!==p.id).join(','))}`:'/fa/compare'} className="equipment-comparison__remove" aria-label={`حذف ${p.title} از مقایسه`}><X size={20}/></Link><p className="equipment-comparison__category">{categoryDisplayName({storefront:p.storefront,slug:p.categorySlug,name:p.categoryName})}</p><EquipmentProductVisual product={p} compact showDetails={productIndex===0}/><h2>{p.title}</h2><p className="equipment-comparison__price">{formatProductPrice(p.priceMinor,p.currency)??'قیمت ثبت نشده'}</p><Link className="equipment-comparison__detail equipment-comparison__control" href={`${storefrontPaths[p.storefront]}/${p.slug}`}>مشاهده محصول<ArrowRight size={18} aria-hidden="true"/></Link></div></th>)}</tr></thead><tbody>{rows.map(([label,...values],index)=><tr key={`${label}-${index}`} className={rowHasDifferences(values)?'equipment-comparison__different':undefined}><th scope="row"><span className="equipment-comparison__metric"><MetricIcon label={label}/><span>{label}</span></span></th>{values.map((value,i)=><td key={items[i].product.id}>{value}</td>)}</tr>)}{differencesOnly&&!rows.length&&<tr><td colSpan={items.length+1}>در مشخصات فنی ثبت‌شده تفاوتی وجود ندارد.</td></tr>}</tbody></table></div><p className="equipment-comparison__hint">مشخصات بدون تبدیل یا حدس واحد نمایش داده می‌شوند. نبود اطلاعات به معنی صفر یا تأیید کیفیت نیست. افزودن به سبد موجودی را رزرو نمی‌کند.</p></>}

  </>}
  {status!=='invalid'&&!items.length&&candidateForm}
  <aside className="equipment-comparison__footer equipment-comparison__panel"><div><Compass size={38} aria-hidden="true"/><p>همراه مناسب سفر تو کدام است؟</p></div><Link className="button-primary" href="/fa/travel-shop">بازگشت به تجهیزات<ArrowRight size={21} aria-hidden="true"/></Link></aside>

  {status!=='invalid'&&items.length>0&&<details className="equipment-comparison__supplement"><summary>ارزیابی‌ها و شرایط خرید</summary><div className="equipment-comparison__supplement-scroll" tabIndex={0} role="region" aria-label="ارزیابی‌ها و شرایط خرید محصولات"><table><caption className="sr-only">اطلاعات محصول، ارزیابی‌ها و شرایط خرید</caption><thead><tr><th scope="col">معیار</th>{items.map(item=><th scope="col" key={item.product.id}>{item.product.title}</th>)}</tr></thead><tbody>{extraRows.map(([label,...values],index)=><tr key={`${label}-${index}`}><th scope="row">{label}</th>{values.map((value,i)=><td key={items[i].product.id}>{value}</td>)}</tr>)}<tr className="equipment-comparison__purchase"><th scope="row">انتخاب برای خرید</th>{items.map(i=><td key={i.product.id}>{i.availability.canAdd?<AddCartForm productId={i.product.id} maxQuantity={i.availability.maxQuantity}/>:<span>فعلاً قابل خرید نیست</span>}</td>)}</tr></tbody></table></div></details>}
  {status!=='invalid'&&items.length>0&&ids.length<4&&<details className="equipment-comparison__candidate"><summary>افزودن محصول هم‌دسته به مقایسه</summary>{candidateForm}</details>}
 </main>;
}
