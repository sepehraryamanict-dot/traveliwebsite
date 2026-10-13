import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../../lib/auth/guards';
import { db } from '../../../../lib/db';
import { productService, catalogMediaOptions } from '../../../../modules/products/infrastructure';
import { ProductForm } from '../../../../components/products/product-form';
import { productStateLabels } from '../../../../modules/products/application/form-state';
import { pageMetadata } from '../../../../modules/seo/metadata';
import { parseAdminProductQuery } from '../../../../modules/products/domain/validation';
export const metadata = pageMetadata('/fa/admin/products', 'مدیریت محصولات');
export const dynamic = 'force-dynamic';
export default async function ProductManager({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  let user;
  try { user = await requireRole('Admin'); }
  catch (error) { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); if (error instanceof Error && error.message === 'FORBIDDEN') return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">دسترسی مجاز نیست</h1><p className="mt-5">مدیریت محصولات فقط برای مدیر سایت در دسترس است.</p></main>; throw error; }
  const query = parseAdminProductQuery(await searchParams);
  const [documents, categories, media] = await Promise.all([query.invalid ? Promise.resolve([]) : productService.list({ id: user.id, roles: user.roles.map(role => role.role) }, query.storefront), db.productCategory.findMany({ orderBy: { name: 'asc' } }), catalogMediaOptions()]);
  const products = documents.filter(product => !query.categoryId || product.categoryId === query.categoryId);
  return <main className="mx-auto max-w-5xl px-6 py-12"><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">مدیریت محصولات</h1><Link href="/fa/admin/content" className="font-bold underline">مدیریت محتوا</Link></div><p className="mt-5 leading-8 text-muted">محصول را به صورت پیش‌نویس ثبت کنید و پس از بررسی و تأیید، در کاتالوگ منتشر کنید.</p><ProductForm categories={categories} media={media} currency={process.env.SETTLEMENT_CURRENCY ?? 'IRR'} /><section className="mt-10"><h2 className="text-2xl font-bold">محصولات ثبت‌شده</h2><form action="/fa/admin/products" method="get" className="mt-6 flex flex-wrap items-end gap-4"><label className="text-sm font-bold">فیلتر مجموعه<select name="storefront" defaultValue={query.storefront ?? ''} className="field-input mt-2"><option value="">همه مجموعه‌ها</option><option value="JEWELI">جوولی</option><option value="TRAVEL_SHOP">تجهیزات سفر</option></select></label><label className="text-sm font-bold">فیلتر دسته‌بندی<select name="categoryId" defaultValue={query.categoryId ?? ''} className="field-input mt-2"><option value="">همه دسته‌ها</option>{categories.map(category => <option key={category.id} value={category.id}>{category.storefront === 'JEWELI' ? 'جوولی' : 'تجهیزات سفر'}: {category.name}</option>)}</select></label><button className="button-primary">اعمال فیلتر محصولات</button><Link href="/fa/admin/products" className="py-3 underline">پاک کردن فیلتر</Link></form>{query.invalid && <p role="status" className="mt-5">فیلتر انتخاب‌شده معتبر نیست.</p>}{products.length ? <ul className="mt-5 divide-y divide-line">{products.map(product => <li key={product.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><Link href={`/fa/admin/products/${product.id}`} className="font-bold underline underline-offset-4">{product.title}</Link><p className="mt-2 text-sm text-muted">{product.storefront === 'JEWELI' ? 'جوولی' : 'تجهیزات سفر'} · {productStateLabels[product.state]}</p></div>{product.seedOnly && <span className="rounded-full bg-accent/25 px-3 py-2 text-xs">نمونه آزمایشی</span>}</li>)}</ul> : <p className="mt-5">محصولی با این فیلتر پیدا نشد.</p>}</section></main>;
}
