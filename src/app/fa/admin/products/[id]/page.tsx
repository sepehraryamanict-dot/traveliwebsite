import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { requireRole } from '../../../../../lib/auth/guards';
import { db } from '../../../../../lib/db';
import { productService } from '../../../../../modules/products/infrastructure';
import { ProductForm, ProductWorkflow } from '../../../../../components/products/product-form';
import { pageMetadata } from '../../../../../modules/seo/metadata';
export const metadata = pageMetadata('/fa/admin/products', 'ویرایش محصول');
export const dynamic = 'force-dynamic';
export default async function ProductEditor({ params }: { params: Promise<{ id: string }> }) {
  let user;
  try { user = await requireRole('Admin'); }
  catch (error) { if (error instanceof Error && error.message === 'AUTH_REQUIRED') redirect('/fa/login'); if (error instanceof Error && error.message === 'FORBIDDEN') return <main className="mx-auto max-w-4xl px-6 py-12"><h1 className="text-3xl font-bold">دسترسی مجاز نیست</h1></main>; throw error; }
  const { id } = await params;
  let product;
  try { product = await productService.get({ id: user.id, roles: user.roles.map(role => role.role) }, id); }
  catch (error) { if (error instanceof Error && error.message === 'NOT_FOUND') notFound(); throw error; }
  const [categories, media] = await Promise.all([db.productCategory.findMany({ where: { storefront: product.storefront }, orderBy: { name: 'asc' } }), db.mediaAsset.findMany({ where: { visibility: 'public' }, select: { id: true, alt: true } })]);
  return <main className="mx-auto max-w-5xl px-6 py-12"><Link href="/fa/admin/products" className="font-bold underline">بازگشت به مدیریت محصولات</Link><h1 className="mt-7 text-3xl font-bold">ویرایش محصول</h1><ProductWorkflow product={product} /><ProductForm product={product} categories={categories} media={media} currency={process.env.SETTLEMENT_CURRENCY ?? 'IRR'} /></main>;
}
