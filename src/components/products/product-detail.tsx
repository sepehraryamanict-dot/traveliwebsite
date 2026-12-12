import Image from 'next/image';
import Link from 'next/link';
import { cache } from 'react';
import type {ReactNode} from 'react';
import { publishedProduct } from '../../modules/products/infrastructure/published';
import { storefrontPaths, type PublicProduct } from '../../modules/products/domain/types';
import { formatProductPrice, productStructuredData } from '../../modules/seo/product-data';
import {categoryDisplayName} from '../../modules/products/domain/category-labels';
import type {RatingSummary} from '../../modules/ratings/domain/types';
import {EquipmentProductDetail} from './equipment-product-detail';
export const detailProduct = cache(publishedProduct);
export function ProductDetail({ product,purchase,reviews,editorial,related,children,rating }: { product: PublicProduct;rating?:RatingSummary|null;purchase?:ReactNode;reviews?:ReactNode;editorial?:ReactNode;related?:ReactNode;children?:ReactNode }) {
  if(product.storefront==='TRAVEL_SHOP')return <EquipmentProductDetail product={product} rating={rating} purchase={purchase} reviews={reviews} editorial={editorial} related={related}>{children}</EquipmentProductDetail>;
  const base = storefrontPaths[product.storefront];
  const store = product.storefront === 'SOUVENIR_SHOP' ? 'سوغات' : product.storefront === 'JEWELI' ? 'جوولی' : 'تجهیزات سفر';
  const price = formatProductPrice(product.priceMinor, product.currency);
  return <main id="main" className="store-product-detail mx-auto max-w-6xl px-6 py-12">
    <Link href={base} className="inline-block py-3 text-sm font-bold underline underline-offset-4">بازگشت به {store}</Link>
    <Link href={`${base}?category=${product.categorySlug}`} className="ms-5 inline-block py-3 text-sm underline underline-offset-4">مشاهده محصولات این دسته</Link>
    <div className="mt-6 grid items-start gap-9 lg:grid-cols-2"><div className="surface-card store-detail-media overflow-hidden"><div className="flex aspect-[3/2] items-center justify-center bg-primary-soft">{product.mediaUrl ? <Image src={product.mediaUrl} alt={product.seedOnly ? 'طرح نمونه آزمایشی؛ تصویر محصول واقعی نیست' : product.title} width={720} height={480} unoptimized className="h-full w-full object-contain" /> : <p className="text-muted">تصویر محصول ثبت نشده است</p>}</div>{product.seedOnly && <p className="border-t border-line bg-accent/20 px-6 py-4 text-sm leading-7">نمونه آزمایشی؛ طرح، اطلاعات و قیمت این محصول واقعی نیست.</p>}</div>
    <section className="min-w-0"><p className="text-sm font-bold text-muted">{categoryDisplayName({storefront:product.storefront,slug:product.categorySlug,name:product.categoryName})}</p><h1 className="mt-4 break-words text-3xl font-bold leading-relaxed sm:text-4xl">{product.title}</h1>{product.brand && <p className="mt-4 text-muted">برند: {product.brand}</p>}{price && <p className="mt-7 text-2xl font-bold">{price}</p>}{purchase??<div className="mt-7 rounded-2xl border border-line bg-primary-soft p-5"><p className="font-bold">خرید آنلاین در این مرحله فعال نیست</p><p className="mt-2 text-sm leading-7 text-muted">اطلاعات منتشرشده محصول را بررسی کنید و مجموعه‌های دیگر را ببینید.</p></div>}{product.storefront!=='JEWELI'&&<nav className="mt-6 flex flex-wrap gap-5"><Link className="underline" href={`/fa/compare?ids=${product.id}`}>مقایسه با محصول هم‌دسته</Link><Link className="underline" href="/fa/choosing-guide">راهنمای انتخاب</Link></nav>}</section></div>
    {product.storefront!=='JEWELI'&&editorial}
    <section className="surface-card mt-10 p-7"><h2 className="text-2xl font-bold">دربارهٔ محصول</h2><p className="mt-5 whitespace-pre-wrap break-words leading-9 text-muted">{product.body}</p></section>
    {product.specifications.length > 0 && <section className="surface-card mt-10 p-7"><h2 className="text-2xl font-bold">مشخصات محصول</h2><dl className="mt-5 divide-y divide-line">{product.specifications.map(spec => <div key={spec.key} className="grid gap-2 py-4 sm:grid-cols-[1fr_2fr]"><dt className="break-words font-bold">{spec.key}</dt><dd className="break-words leading-7 text-muted">{spec.value}</dd></div>)}</dl></section>}
    {product.warranty && <section className="surface-card mt-6 p-7"><h2 className="text-xl font-bold">اطلاعات ضمانت</h2><p className="mt-4 whitespace-pre-wrap break-words leading-8 text-muted">{product.warranty}</p></section>}
    {children}
    {reviews}
    {product.storefront!=='JEWELI'&&related}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productStructuredData(product, process.env.APP_URL ?? 'http://localhost:3000') }} />
  </main>;
}
