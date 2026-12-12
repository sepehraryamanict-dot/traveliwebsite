import Link from 'next/link';
import Image from 'next/image';
import type {ReactNode} from 'react';
import type {RatingSummary} from '../../modules/ratings/domain/types';
import {StarIcon} from '@phosphor-icons/react/dist/ssr/Star';
import type {PublicProduct} from '../../modules/products/domain/types';
import {formatProductPrice,productStructuredData} from '../../modules/seo/product-data';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
import {ScalesIcon} from '@phosphor-icons/react/dist/ssr/Scales';
import {ShieldCheckIcon} from '@phosphor-icons/react/dist/ssr/ShieldCheck';
import {ListChecksIcon} from '@phosphor-icons/react/dist/ssr/ListChecks';
import {ArrowLeftIcon} from '@phosphor-icons/react/dist/ssr/ArrowLeft';
import {EquipmentProductVisual} from './equipment-product-visual';
import {EquipmentProductTabs} from './equipment-product-tabs';
import {equipmentSummarySpecs} from './equipment-product-media';
import {CubeIcon} from '@phosphor-icons/react/dist/ssr/Cube';
import {BagIcon} from '@phosphor-icons/react/dist/ssr/Bag';
import {ShoppingCartIcon} from '@phosphor-icons/react/dist/ssr/ShoppingCart';
import {GridFourIcon} from '@phosphor-icons/react/dist/ssr/GridFour';
const collections=[{slug:'hiking-boots',image:'boots',title:'کفش کوهنوردی'},{slug:'lighting',image:'headlamp',title:'روشنایی مسیر'},{slug:'tents',image:'tent',title:'چادر کمپینگ'}];
function EquipmentOtherCollections(){return <nav className="equipment-other-collections" aria-label="کشف دسته‌های دیگر تجهیزات"><h2>کشف مجموعه‌های دیگر</h2><div>{collections.map(item=><Link key={item.slug} href={`/fa/travel-shop?category=${item.slug}#store-catalog`}><span><Image src={`/images/travel-shop/technical-${item.image}-v1.png`} alt="" fill sizes="140px"/></span><strong>{item.title}</strong></Link>)}</div></nav>;}
export function EquipmentProductDetail({product,purchase,reviews,editorial,related,children,rating}:{product:PublicProduct;rating?:RatingSummary|null;purchase?:ReactNode;reviews?:ReactNode;editorial?:ReactNode;related?:ReactNode;children?:ReactNode}){
 const summary=equipmentSummarySpecs(product);
 const facts=summary.length?summary.slice(0,2):[{key:'دسته',value:categoryDisplayName({storefront:product.storefront,slug:product.categorySlug,name:product.categoryName})},{key:'کد محصول',value:product.sku}];
 const rows=product.specifications.length?product.specifications:['وزن','ظرفیت','جنس','ابعاد','کاربرد','ضمانت'].map(key=>({key,value:key==='ضمانت'?(product.warranty??'ثبت نشده'):'ثبت نشده'}));
 const category=categoryDisplayName({storefront:product.storefront,slug:product.categorySlug,name:product.categoryName}),price=formatProductPrice(product.priceMinor,product.currency);
 return <main id="main" className="equipment-product-page store-container">
  <nav className="equipment-breadcrumb" aria-label="مسیر صفحه"><Link href="/fa/travel-shop">تجهیزات سفر</Link><span>/</span><Link href={`/fa/travel-shop?category=${product.categorySlug}`}>{category}</Link><span>/</span><span aria-current="page">{product.title}</span></nav>
  <div className="equipment-product-grid">
   <section className="equipment-product-buy" aria-labelledby="equipment-product-title">
    <Link className="equipment-product-category" href={`/fa/travel-shop?category=${product.categorySlug}`}>{category}</Link>
    <h1 id="equipment-product-title">{product.title}</h1>
    {rating!==undefined&&<p className="equipment-product-rating"><StarIcon size={18} weight={rating?.average?'fill':'regular'} aria-hidden="true"/>{rating===null?'امتیازها موقتاً در دسترس نیستند':rating.average===null?'هنوز ارزیابی نشده':<><strong>{rating.average.toLocaleString('fa-IR',{maximumFractionDigits:1})}</strong><span>از ۵</span><span>({rating.count.toLocaleString('fa-IR')} ارزیابی)</span></>}</p>}
    {product.brand&&<p className="equipment-product-brand">برند: {product.brand}</p>}
    <p className="equipment-product-summary">{product.body}</p>
    <dl className="equipment-product-facts">{facts.map(fact=><div key={fact.key}><dt>{fact.key}</dt><dd>{fact.value}</dd></div>)}</dl>
    <div className="equipment-product-decision">
     {price&&<p className="equipment-product-price">{price}</p>}
     <div className="equipment-product-purchase">{purchase??<div className="equipment-purchase-control" data-purchasable="false"><p className="equipment-purchase-status">خرید آنلاین در این مرحله فعال نیست.</p><button type="button" className="button-primary" disabled>فعلاً قابل خرید نیست</button></div>}</div>
     <nav className="equipment-product-actions" aria-label="انتخاب محصول"><Link className="equipment-outline-button" href={`/fa/compare?ids=${product.id}`}><ScalesIcon size={22} aria-hidden="true"/>مقایسه محصول</Link></nav>
    </div>
    {product.seedOnly&&<p className="equipment-sample-notice">نمونه آزمایشی؛ اطلاعات و قیمت این محصول واقعی نیست.</p>}
    <div className="equipment-product-assurance">
     <div><ShieldCheckIcon size={25} aria-hidden="true"/><span><strong>اطلاعات ضمانت</strong><small>{product.warranty??'ضمانت ثبت نشده است'}</small></span></div>
     <Link href="/fa/choosing-guide"><ListChecksIcon size={25} aria-hidden="true"/><span><strong>راهنمای انتخاب</strong><small>بررسی مشخصات پیش از خرید</small></span></Link>
     <Link href="/fa/cart"><ShoppingCartIcon size={25} aria-hidden="true"/><span><strong>سبد خرید</strong><small>بررسی شرایط سفارش</small></span></Link>
    </div>
   </section>
   <EquipmentProductVisual key={product.id} product={product}/>
  </div>
  <EquipmentProductTabs specifications={<section className="equipment-specification-panel"><h2 className="sr-only">مشخصات فنی</h2>{!product.specifications.length&&<p className="equipment-specs-missing">مشخصات فنی برای این محصول ثبت نشده است.</p>}<dl>{rows.map(spec=>{const Icon=/وزن|weight/i.test(spec.key)?BagIcon:/ظرفیت|حجم|capacity/i.test(spec.key)?CubeIcon:GridFourIcon;return <div key={spec.key}><dt><Icon size={19} aria-hidden="true"/>{spec.key}</dt><dd>{spec.value}</dd></div>;})}</dl></section>} description={<section className="equipment-description-panel"><h2>دربارهٔ محصول</h2><p>{product.body}</p>{product.warranty&&<><h3>اطلاعات ضمانت</h3><p>{product.warranty}</p></>}{children}{editorial&&<div className="equipment-product-editorial">{editorial}</div>}</section>} reviews={reviews??<p className="equipment-muted">هنوز نظری برای این محصول ثبت نشده است.</p>} aside={related??<EquipmentOtherCollections/>}/>
  <Link className="equipment-product-back" href="/fa/travel-shop"><ArrowLeftIcon size={20} aria-hidden="true"/>بازگشت به تجهیزات سفر</Link>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:productStructuredData(product,process.env.APP_URL??'http://localhost:3000')}}/>
 </main>;
}
