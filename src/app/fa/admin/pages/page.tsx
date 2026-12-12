import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '../../../../lib/auth/guards';
import { db } from '../../../../lib/db';
import { pageDefinitions, pageSlugs } from '../../../../modules/content/domain/pages';
import { PageCreateForm } from '../../../../components/content/page-form';
import { AdminAccessDenied } from '../../../../components/content/admin-access-denied';
import { pageMetadata } from '../../../../modules/seo/metadata';
import {ContactSettingsHelp} from '../../../../components/content/contact-settings-help';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata('/fa/admin/pages','مدیریت صفحات سایت');
export default async function PageManager() {
  try { await requireRole('Admin'); }
  catch(error) { if(error instanceof Error && error.message==='AUTH_REQUIRED') redirect('/fa/login'); if(error instanceof Error && error.message==='FORBIDDEN') return <AdminAccessDenied />; throw error; }
  const documents = await db.content.findMany({ where:{ locale:'fa', kind:'page', slug:{in:[...pageSlugs]} }, select:{ id:true, slug:true, title:true, state:true, version:true, publishedAt:true } });
  const missing = pageSlugs.filter(slug=>!documents.some(item=>item.slug===slug));
  return <main className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-3xl font-bold">مدیریت صفحات سایت</h1><p className="mt-5 leading-8 text-muted">محتوای درباره الی و ارتباط را از گردش انتشار مشترک سایت مدیریت کنید.</p><div className="mt-8 grid gap-5 sm:grid-cols-2">{pageSlugs.map(slug=>{const item=documents.find(doc=>doc.slug===slug);return <article key={slug} className="surface-card p-6"><h2 className="text-2xl font-bold">{pageDefinitions[slug].title}</h2><p className="mt-4 text-muted">{item ? `وضعیت: ${item.state} · نسخه ${item.version}` : 'هنوز پیش‌نویسی ثبت نشده است.'}</p>{item?.publishedAt && <p className="mt-3 text-sm">نسخهٔ منتشرشده فعال است.</p>}<div className="mt-5 flex flex-wrap gap-5">{item && <Link href={`/fa/admin/content/${item.id}`} className="button-primary">ویرایش {pageDefinitions[slug].title}</Link>}<Link href={pageDefinitions[slug].path} className="py-3 font-bold underline">مشاهده صفحه</Link></div></article>;})}</div><Link href="/fa/admin/pages/home-cards" className="mt-6 inline-block font-bold underline">ویرایش کارت‌های صفحهٔ هوم</Link><Link href="/fa/admin/pages/about-eli" className="mt-6 block font-bold underline">ویرایش فصل‌ها و تصاویر درباره الی</Link><ContactSettingsHelp/><PageCreateForm slots={missing} /></main>;
}
