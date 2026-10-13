import Link from 'next/link';
import { db } from '../../lib/db';
import { publishedProducts } from '../../modules/products/infrastructure/published';
import { storefrontPaths, type Storefront, type CatalogQuery } from '../../modules/products/domain/types';
import { catalogStructuredData } from '../../modules/seo/product-data';
import { ProductCard } from './product-card';
export async function CatalogList({ storefront, query }: { storefront: Storefront; query: CatalogQuery }) {
  const [products, categories] = await Promise.all([publishedProducts(storefront, query), db.productCategory.findMany({ where: { storefront }, orderBy: { name: 'asc' } })]);
  const jeweli = storefront === 'JEWELI';
  const title = jeweli ? 'جوولی' : 'تجهیزات سفر';
  const base = storefrontPaths[storefront];
  return <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
    <section className="relative overflow-hidden rounded-[2rem] border border-line bg-primary-soft p-7 sm:p-12"><div aria-hidden="true" className={`absolute -end-10 -top-10 h-44 w-44 rounded-full ${jeweli ? 'bg-secondary/35' : 'bg-accent/40'}`} /><p className="relative text-sm font-bold tracking-wide">TRAVELI COLLECTION</p><h1 className="relative mt-5 text-4xl font-bold sm:text-5xl">{title}</h1><p className="relative mt-5 max-w-xl text-lg leading-9 text-muted">{jeweli ? 'جزئیاتی کوچک برای همراهی با روایت‌های بزرگ سفر.' : 'همراه‌های کاربردی برای مسیرهای تازه و تجربه‌های به‌یادماندنی.'}</p><p className="relative mt-6 inline-block rounded-xl bg-white px-4 py-3 text-sm font-bold">خرید آنلاین در این مرحله فعال نیست</p></section>
    <section className="mt-10" aria-label="کاتالوگ محصولات"><div className="flex flex-wrap items-end justify-between gap-5"><div><h2 className="text-2xl font-bold">کشف مجموعه</h2><p className="mt-2 text-sm text-muted">{new Intl.NumberFormat('fa-IR').format(products.length)} محصول منتشرشده</p></div><form action={base} method="get" className="flex flex-wrap items-end gap-3"><label className="min-w-48 text-sm font-bold">دسته‌بندی محصولات<select name="category" defaultValue={query.category ?? ''} className="field-input mt-2"><option value="">همه دسته‌بندی‌ها</option>{categories.map(category => <option key={category.id} value={category.slug}>{category.name}</option>)}</select></label><button className="button-primary">اعمال دسته‌بندی</button>{(query.category || query.invalid) && <Link className="px-3 py-3 text-sm underline" href={base}>پاک کردن فیلتر</Link>}</form></div>
    {query.invalid ? <div role="status" className="surface-card mt-7 p-8"><h3 className="font-bold">دسته‌بندی نامعتبر است.</h3><p className="mt-3 text-muted">یک دسته‌بندی از فهرست انتخاب کنید.</p></div> : products.length ? <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{products.map(product => <ProductCard key={product.id} product={product} />)}</div> : <div role="status" className="surface-card mt-7 p-10 text-center"><div aria-hidden="true" className="mx-auto mb-5 h-3 w-16 rounded-full bg-secondary"/><p className="font-bold">محصولی برای این دسته‌بندی منتشر نشده است.</p><p className="mt-3 leading-7 text-muted">می‌توانید مجموعه کامل را ببینید یا دسته‌بندی دیگری انتخاب کنید.</p><Link href={base} className="button-primary mt-6">مشاهده همه محصولات</Link></div>}</section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: catalogStructuredData(products, process.env.APP_URL ?? 'http://localhost:3000') }} />
  </main>;
}
